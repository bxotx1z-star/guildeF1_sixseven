import type { ComponentProps } from 'react';
import styles from './shimmer-link.module.css';

// Magic UI Shimmer Button adapted for anchor navigation and CSS Modules.
// https://magicui.design/docs/components/shimmer-button
export function ShimmerLink({ children, className = '', ...props }: ComponentProps<'a'>) {
  return (
    <a {...props} className={`${styles.link} ${className}`}>
      <span aria-hidden="true" className={styles.spark} />
      {children}
    </a>
  );
}
