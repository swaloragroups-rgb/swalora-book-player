export interface Note {
  id: string;
  pageNum: number;
  text: string;
  /** 0–1 of the page */
  posX: number;
  posY: number;
  createdAt: number;
  updatedAt: number;
}
