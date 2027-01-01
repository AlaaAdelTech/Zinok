/**
 * @file src/shared/ui/index.ts
 * @description Barrel for the shared UI primitive layer.
 *
 * This layer is the only place new presentational primitives should be added. Components in
 * `features/*` and `components/*` consume from here; they must not re-implement a dialog,
 * an avatar or a button variant locally.
 *
 * Roadmap (docs/ARCHITECTURE.md §8): Popover, Tooltip, Toast.
 * Done: Modal, useFocusTrap, Avatar, AvatarGroup, Collapse, Button, IconButton, Field,
 * Skeleton, SkeletonLines, EmptyState.
 */

export { Modal, type ModalProps } from './Modal';
export { useFocusTrap } from './useFocusTrap';
export { Collapse, type CollapseProps } from './Collapse';
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from './Button';
export {
  IconButton,
  type IconButtonProps,
  type IconButtonSize,
  type IconButtonTone,
} from './IconButton';
export { Field, type FieldProps } from './Field';
export { Skeleton, SkeletonLines, type SkeletonProps } from './Skeleton';
export { EmptyState, type EmptyStateProps } from './EmptyState';
export {
  Avatar,
  AvatarGroup,
  type AvatarProps,
  type AvatarGroupItem,
  type AvatarSize,
  type AvatarShape,
  type AvatarPresence,
} from './Avatar';
