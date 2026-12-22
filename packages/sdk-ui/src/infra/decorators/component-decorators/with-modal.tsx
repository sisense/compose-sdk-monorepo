import { useModalContext } from '@/infra/contexts/modal-provider/modal-context';
import { ModalProvider } from '@/infra/contexts/modal-provider/modal-provider';

import type { ComponentDecorator } from './as-sisense-component';

/** Configuration of {@link withModal}. */
type ModalConfig = {
  /** Whether the component gets its own modal root when no ancestor provides one. */
  shouldHaveOwnModalRoot?: boolean;
};

/**
 * Adds a modal root to the component when it should have its own and no ancestor provides one.
 *
 * @param config - Whether the component should have its own modal root.
 * @returns A function that wraps a component in a modal provider when needed.
 */
export const withModal: ComponentDecorator<ModalConfig> = (config = {}) => {
  const { shouldHaveOwnModalRoot } = config;
  return (Component) => {
    return function ModalRoot(props) {
      const modalContext = useModalContext();
      const hasParentModalRoot = !!modalContext;
      const shouldInitializeModalRoot = shouldHaveOwnModalRoot && !hasParentModalRoot;

      if (shouldInitializeModalRoot) {
        return (
          <ModalProvider>
            <Component {...props} />
          </ModalProvider>
        );
      }

      return <Component {...props} />;
    };
  };
};
