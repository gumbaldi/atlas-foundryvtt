import { formatDocumentTitle } from '../render/document-title';
import type { AtlasDiaryInvitation, AtlasMessage } from '../atlas-types';

export type PopupLayout = 'text' | 'image' | 'invitation';

/**
 * What the `invitation` layout shows: the latest session log. `onDismiss` is set for the login
 * trigger only and powers the "Don't remind me again for this log" button.
 */
export interface PopupInvitation {
  sessionLog: NonNullable<AtlasDiaryInvitation['sessionLog']>;
  onDismiss?: () => void;
}

/** Font Awesome icon per notification kind; unknown kinds fall back to a bell at the call site. */
export const KIND_ICONS: Record<string, string> = {
  'gm-announcement': 'fa-solid fa-bullhorn',
  'document-new': 'fa-solid fa-file-circle-plus',
  'document-updated': 'fa-solid fa-file-pen',
  'document-media': 'fa-solid fa-photo-film',
  'support-ticket': 'fa-solid fa-life-ring',
  'diary-invite': 'fa-solid fa-book-bookmark',
  'diary-entry': 'fa-solid fa-book',
  'agent-content': 'fa-solid fa-robot',
};

export const POPUP_MAX_OPEN = 3;
const CASCADE_STEP_PX = 30;

/** `imageSrc` is the already sanitized picture URL (empty when absent or unsafe). */
export function popupLayout(message: Pick<AtlasMessage, 'kind'>, imageSrc: string): PopupLayout {
  return message.kind === 'document-media' && imageSrc ? 'image' : 'text';
}

/**
 * Headline of a notification. The backend's `subject` is only the generic kind label
 * (e.g. "New document unlocked"), so the document's name is appended to it. A subject
 * that already contains the name is shown as it is.
 */
export function notificationTitle(message: Pick<AtlasMessage, 'subject' | 'documentName' | 'documentModuleType'>, fallback: string): string {
  const documentTitle = message.documentName ? formatDocumentTitle(message.documentModuleType ?? '', message.documentName) : '';
  if (message.subject && documentTitle && !message.subject.includes(documentTitle)) return `${message.subject}: ${documentTitle}`;
  return message.subject || documentTitle || fallback;
}

/** Title of the handout window: the game master's caption, else the usual notification title. */
export function handoutTitle(
  message: Pick<AtlasMessage, 'subject' | 'documentName' | 'documentModuleType' | 'mediaCaption'>,
  fallback: string,
): string {
  return message.mediaCaption?.trim() || notificationTitle(message, fallback);
}

/** Window width and the height used to centre it vertically, per layout. */
const POPUP_GEOMETRY: Record<PopupLayout, { width: number; approxHeight: number }> = {
  text: { width: 420, approxHeight: 320 },
  // The session-log invitation carries a picture plus text next to it, so it gets more room.
  invitation: { width: 480, approxHeight: 320 },
  image: { width: 640, approxHeight: 520 },
};

export function popupGeometry(layout: PopupLayout): { width: number; approxHeight: number } {
  return POPUP_GEOMETRY[layout];
}

/** Plain text only; the HTML `body` is never shown here. */
export function popupBody(message: Pick<AtlasMessage, 'bodyPlainText'>): string {
  return message.bodyPlainText ?? '';
}

export function canOpenAnother(openCount: number, max: number = POPUP_MAX_OPEN): boolean {
  return openCount < max;
}

export function cascadeOffset(index: number): number {
  return index * CASCADE_STEP_PX;
}
