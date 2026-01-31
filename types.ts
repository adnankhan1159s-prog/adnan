
export interface ImageFile {
  id: string;
  file: File;
  previewUrl: string;
  aiDescription?: string;
  status: 'pending' | 'analyzing' | 'completed' | 'error';
}

export interface PdfConfig {
  margin: number;
  format: 'a4' | 'letter' | 'legal';
  orientation: 'p' | 'l';
  includeSummary: boolean;
}
