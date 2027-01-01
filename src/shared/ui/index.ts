/**
 * @file src/shared/ui/index.ts
 * @description Barrel for the shared UI primitive layer.
 *
 * This layer is the only place new presentational primitives should be added. Components in
 * `features/*` and `components/*` consume from here; they must not re-implement a dialog,
 * an avatar or a button variant locally.
 *
 * Roadmap (docs/ARCHITECTURE.md §8): Button, IconButton, Field, Popover, Tooltip, Skeleton,
 * Toast, EmptyState. Done: Modal, useFocusTrap, Avatar, AvatarGroup, Collapse.
 */

export { Modal, type ModalProps } from './Modal';
export { useFocusTrap } from './useFocusTrap';
export { Collapse, type CollapseProps } from './Collapse';
export {
  Avatar,
  AvatarGroup,
  type AvatarProps,
  type AvatarGroupItem,
  type AvatarSize,
  type AvatarShape,
  type AvatarPresence,
} from './Avatar';
