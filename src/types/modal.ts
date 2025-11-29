// src/types/modal.ts
import type { NYTBook } from './index';

export interface BookModalProps {
  book: NYTBook;
  onClose: () => void;
  isLiked: boolean;
  onLikeToggle: (e: React.MouseEvent) => Promise<void>;
}