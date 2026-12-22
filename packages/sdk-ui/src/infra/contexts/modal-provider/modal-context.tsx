import { createContext, useContext } from 'react';

/** Options of a modal to open. */
export interface ModalOptions {
  /** Title of the modal. */
  title?: string;
  /** Content of the modal. */
  content: React.ReactNode;
  /** Width of the modal, in `measurement` units. */
  width?: number;
  /** Height of the modal, in `measurement` units. */
  height?: number;
  /** Unit of `width` and `height`: percent of the viewport or pixels. */
  measurement?: '%' | 'px';
}

/** A modal in the stack of open modals. */
export type ModalInstance = {
  /** Unique identifier of the modal. */
  id: string;
  /** Options the modal was opened with. */
  options: ModalOptions;
  /** Element the modal is anchored to. */
  anchorEl: HTMLElement;
  /** Called when the modal closes. */
  resolve: () => void;
};

/** Opens a modal and resolves with its identifier. */
export type OpenModalFn = (options: ModalOptions) => Promise<string>; // Returns modal ID
/** Closes the modal with the given identifier, or the top modal when none is given. */
export type CloseModalFn = (modalId?: string) => void; // Close specific modal or top modal

type ModalSettings = {
  openModal: OpenModalFn;
  closeModal: CloseModalFn;
  closeAllModals: () => void;
  getModalStack: () => ModalInstance[];
  isModalOpen: (modalId: string) => boolean;
};

export const ModalContext = createContext<ModalSettings | null>(null);

/**
 * Hook to get the modal context (modal API).
 *
 * @returns The modal context.
 */
export const useModalContext = () => useContext(ModalContext);
