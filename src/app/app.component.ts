import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {SidebarComponent} from './sidebar/sidebar.component';
import {FileTreeComponent} from './sidebar/file-tree/file-tree.component';
import {ReaderComponent} from './reader/reader.component';
import {ReaderFontStyle, ReaderTextSize, ThemeService} from './services/theme.service';
import {FileTreeService} from './services/file-tree.service';
import {ContentService} from './services/content.service';
import {NgIf} from '@angular/common';
import {FileListResponse, FileNode} from './models/FIleNode';
import {SidebarService} from './services/sidebar.service';
import {SourceChangeService} from './services/source-change.service';
import {FormsModule} from '@angular/forms';

interface RecentRepository {
  url: string;
  name: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SidebarComponent, NgIf, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'elytra-notes';

  repoUrl : string = "";
  repoName: string = "";
  recentRepositories: RecentRepository[] = [];

  private readonly recentRepositoriesStorageKey = 'elytra-notes.recentRepositories';

  constructor(public themeService: ThemeService,
    private fileTreeService: FileTreeService,
    private sidebarService: SidebarService,
    private sourceChangeService: SourceChangeService,
  ){}

  sidebarOpen: boolean = true;

  sourceChangeModalVisible: boolean = false;
  themeModalVisible: boolean = false;

  readonly themes = [
    { id: 'light' as const, name: 'Light'},
    { id: 'dark' as const, name: 'Dark'},
    { id: 'beige' as const, name: 'Beige'}
  ];

  readonly fontStyles = [
    { id: 'sans' as const, name: 'Sans'},
    { id: 'serif' as const, name: 'Serif' },
    { id: 'mono' as const, name: 'Mono'}
  ];

  ngOnInit(){
    this.themeService.initTheme();
    this.loadRecentRepositories();

    this.sidebarService.sidebarState$
      .subscribe(state => {
        this.sidebarOpen = state;
      });

    this.sourceChangeService.modalState$
      .subscribe(state => {
        this.sourceChangeModalVisible = state;
      });

    if (this.recentRepositories.length > 0) {
      this.repoUrl = this.recentRepositories[0].url;
      this.changeSource();
    } else {
      this.sourceChangeService.showModal();
    }
  }


  treeData: FileNode[] = []; // final variable which stores the resultant file structure

  fileListResponse!: FileListResponse;
  error: string = "";

  fetchList(){
    this.fileTreeService.fetchFiles().subscribe({
      next: (response) => {
        this.fileListResponse = response;
        this.treeData = this.fileTreeService.convertToFileTree(this.fileListResponse);
      },
      error: (err) =>{
        console.error(err);
        this.error = "Failed to load files list";
      }
    })
  }

  toggleSideBar(){
    this.sidebarOpen = !this.sidebarOpen;
  }

  showSourceChangeModal(){
    this.sourceChangeService.showModal();
  }

  hideSourceChangeModal(){
    this.sourceChangeService.hideModal();
  }

  showThemeModal() {
    this.themeModalVisible = true;
  }

  hideThemeModal() {
    this.themeModalVisible = false;
  }

  selectTheme(theme: 'dark' | 'light' | 'beige') {
    this.themeService.setTheme(theme);
    this.hideThemeModal();
  }

  setReaderTextSize(size: number) {
    if (size >= 1 && size <= 5) {
      this.themeService.setReaderTextSize(size as ReaderTextSize);
    }
  }

  selectReaderFontStyle(style: ReaderFontStyle) {
    this.themeService.setReaderFontStyle(style);
  }

  changeSource(){
    const repository = this.getRepositoryDetails(this.repoUrl);

    if (!repository) {
      return;
    }

    const {url, username, repoName, branch} = repository;
    this.repoUrl = url;
    this.sourceChangeService.userName = username;
    this.sourceChangeService.repoName = repoName;
    this.repoName = repoName;

    this.fileTreeService.changeRepo(username, repoName, branch);
    this.saveRecentRepository({url, name: repoName});
    this.fetchList();
    this.hideSourceChangeModal();
  }

  selectRecentRepository(repository: RecentRepository) {
    this.repoUrl = repository.url;
    this.changeSource();
  }

  private loadRecentRepositories() {
    try {
      const storedRepositories = localStorage.getItem(this.recentRepositoriesStorageKey);

      if (!storedRepositories) {
        return;
      }

      const parsedRepositories: unknown = JSON.parse(storedRepositories);

      if (!Array.isArray(parsedRepositories)) {
        return;
      }

      this.recentRepositories = parsedRepositories
        .filter((repository): repository is string => typeof repository === 'string')
        .slice(0, 3)
        .map(url => this.getRepositoryDetails(url))
        .filter((repository): repository is {url: string; username: string; repoName: string; branch: string} => repository !== null)
        .map(({url, repoName}) => ({url, name: repoName}));
    } catch {
      // Ignore malformed or unavailable local storage and keep the dialog usable.
      this.recentRepositories = [];
    }
  }

  private saveRecentRepository(repository: RecentRepository) {
    this.recentRepositories = [
      repository,
      ...this.recentRepositories.filter(item => item.url !== repository.url)
    ].slice(0, 3);

    try {
      localStorage.setItem(
        this.recentRepositoriesStorageKey,
        JSON.stringify(this.recentRepositories.map(item => item.url))
      );
    } catch {
      // The repository still remains available for this session if storage is unavailable.
    }
  }

  private getRepositoryDetails(repositoryUrl: string): {
    url: string;
    username: string;
    repoName: string;
    branch: string;
  } | null {
    try {
      const url = new URL(repositoryUrl.trim());
      const parts = url.pathname.split('/').filter(Boolean);

      if (parts.length < 2) {
        return null;
      }

      const branch = parts[2] === 'tree' && parts.length > 3
        ? parts.slice(3).join('/')
        : 'main';

      return {
        url: url.toString(),
        username: parts[0],
        repoName: parts[1],
        branch
      };
    } catch {
      return null;
    }
  }
}
