import type { JSX } from 'react';
import React from 'react';

import classNames from 'classnames';

import style from './LazyLoader.module.scss';

/**
 * Props of `LazyLoader`: whether it is loading, an optional caption, and a class name.
 */
export type LazyLoaderProps = {
  className?: string;
  caption?: string;
  isLoading?: boolean;
};

/**
 * Renders the two-dot loading indicator, with an optional caption, while `isLoading` is true. When
 * not loading, it renders only the empty, inactive host element.
 *
 * @param props - The loading state, caption and class name.
 * @returns The loader host element.
 */
const LazyLoader = (props: LazyLoaderProps): JSX.Element => {
  const { className = '', caption = '', isLoading = false } = props;

  const hostClasses = classNames(
    style['loader-two-dots'],
    {
      [style['loader-two-dots--inactive']]: !isLoading,
    },
    className,
  );

  const loaderIndicatorClass = classNames(style.loader, style['loader-two-dots-indicator']);
  const captionClass = classNames(style.caption);

  return (
    <div className={hostClasses}>
      {isLoading && (
        <div data-testid="loader-component" className={loaderIndicatorClass}>
          {caption && (
            <div className={captionClass}>
              <span>{caption}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LazyLoader;
export { LazyLoader };
