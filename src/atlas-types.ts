import { z } from 'zod';
import { MODULE_TYPES } from './constants';

/**
 * DTO shapes are hand-aligned with the backend's Foundry/messages endpoints
 * (packages/backend/src/foundry/, packages/backend/src/messages/).
 * Deliberately duplicated, not imported — this addon must not depend on
 * @atlas/shared.
 *
 * P9: defined as zod schemas (not plain interfaces) so the same definition
 * backs both the compile-time types used throughout `src/` (via `z.infer`,
 * re-exported under their original names below — every existing `import
 * type { AtlasX } from './atlas-types'` keeps working unchanged) and the
 * runtime contract tests in `contract/` that validate these shapes against
 * a live backend. One definition, two consumers — the drift the P9 plan
 * calls out (manually kept-in-sync duplicate types) is no longer possible
 * without a contract-test failure.
 */

const MODULE_TYPE_OR_CUSTOM = [...MODULE_TYPES, 'custom'] as const;
export const ModuleTypeOrCustomSchema = z.enum(MODULE_TYPE_OR_CUSTOM);

export const AtlasDocumentSummarySchema = z.object({
  id: z.string(),
  campaignId: z.string(),
  moduleType: ModuleTypeOrCustomSchema,
  name: z.string(),
  /** Session logs only; Kanka imports often lack it (the number is then part of the name). */
  sessionNumber: z.number().nullable().optional(),
  imageUrl: z.string().optional(),
  heroImageUrl: z.string().optional(),
  tags: z.array(z.string()),
  updatedAt: z.string(),
});
export type AtlasDocumentSummary = z.infer<typeof AtlasDocumentSummarySchema>;

export const DeadlineStateSchema = z.enum(['upcoming', 'due', 'kept', 'archived']);
export type DeadlineState = z.infer<typeof DeadlineStateSchema>;

/** In-world calendar day (numbers only, the backend sends no month names). */
export const DeadlineDaySchema = z.object({
  year: z.number().int(),
  month: z.number().int(),
  day: z.number().int(),
});
export type DeadlineDay = z.infer<typeof DeadlineDaySchema>;

export const AtlasDocumentDetailSchema = AtlasDocumentSummarySchema.extend({
  entry: z.string(),
  readAccess: z.array(z.string()),
  createdAt: z.string(),
  /** Only present when `moduleType === 'custom'` (see foundry-user-documents.service.ts's toDto). */
  customModuleId: z.string().optional(),
  customModuleLabel: z.string().optional(),
  /** Deadline documents only; all optional so an older backend that sends none still validates. */
  startDate: DeadlineDaySchema.optional(),
  dueDate: DeadlineDaySchema.optional(),
  deadlineState: DeadlineStateSchema.optional(),
  /** Negative when overdue, `null` when it cannot be derived. */
  daysRemaining: z.number().nullable().optional(),
  calendarName: z.string().optional(),
});
export type AtlasDocumentDetail = z.infer<typeof AtlasDocumentDetailSchema>;

/** One running (or finished) deadline of a document, as returned by the deadlines overview. */
export const AtlasDeadlineEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  imageUrl: z.string().optional(),
  deadlineState: DeadlineStateSchema,
  dueDate: DeadlineDaySchema.optional(),
  /** Negative when overdue, `null` when it cannot be derived. */
  daysRemaining: z.number().nullable().optional(),
  calendarName: z.string().optional(),
});
export type AtlasDeadlineEntry = z.infer<typeof AtlasDeadlineEntrySchema>;

export const AtlasDeadlineGroupSchema = z.object({
  /** `account-character`: the caller's own character; `selected`: a document the GM picked. */
  source: z.enum(['account-character', 'selected']),
  document: z.object({
    id: z.string(),
    moduleType: ModuleTypeOrCustomSchema,
    name: z.string(),
    sessionNumber: z.number().nullable().optional(),
    imageUrl: z.string().optional(),
    customModuleId: z.string().optional(),
  }),
  deadlines: z.array(AtlasDeadlineEntrySchema),
});
export type AtlasDeadlineGroup = z.infer<typeof AtlasDeadlineGroupSchema>;

export const AtlasDeadlineOverviewSchema = z.object({
  groups: z.array(AtlasDeadlineGroupSchema),
});
export type AtlasDeadlineOverview = z.infer<typeof AtlasDeadlineOverviewSchema>;

/**
 * The latest session log and whether the caller already wrote a diary entry for it. `sessionLog`
 * is `null` when the campaign has no session log yet.
 */
export const AtlasDiaryInvitationSchema = z.object({
  sessionLog: z
    .object({
      id: z.string(),
      name: z.string(),
      sessionNumber: z.number().nullable().optional(),
      imageUrl: z.string().optional(),
      /** ISO date of the real-world session. */
      sessionDate: z.string().optional(),
      inWorldDate: DeadlineDaySchema.optional(),
      calendarName: z.string().optional(),
    })
    .nullable(),
  hasDiaryEntry: z.boolean(),
});
export type AtlasDiaryInvitation = z.infer<typeof AtlasDiaryInvitationSchema>;

export const AtlasNotificationPayloadSchema = z.object({
  campaignId: z.string(),
  body: z.string(),
  bodyPlainText: z.string().optional(),
  documentId: z.string().optional(),
  documentModuleType: ModuleTypeOrCustomSchema.optional(),
  documentName: z.string().optional(),
  documentImageUrl: z.string().optional(),
  /** Only present when documentModuleType === 'custom' — needed to build the nested Atlas deep link. */
  customModuleId: z.string().optional(),
  senderName: z.string().optional(),
  createdAt: z.string(),
});
export type AtlasNotificationPayload = z.infer<typeof AtlasNotificationPayloadSchema>;

/**
 * Payload of the `document:changed` socket event. Thin on purpose: ids, type and
 * change kind only, never content or titles. The server sends it only to users who
 * may read the document; the client refetches through the REST API to get the data.
 */
export const DocumentChangeSchema = z.object({
  campaignId: z.string(),
  moduleType: ModuleTypeOrCustomSchema,
  documentId: z.string().min(1),
  customModuleId: z.string().optional(),
  change: z.enum(['created', 'updated', 'deleted']),
  updatedAt: z.string(),
});
export type DocumentChange = z.infer<typeof DocumentChangeSchema>;

export const TokenExchangeResponseSchema = z.object({
  accessToken: z.string(),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number(),
  scopes: z.array(z.string()),
  campaignId: z.string(),
  worldId: z.string().nullable(),
});
export type TokenExchangeResponse = z.infer<typeof TokenExchangeResponseSchema>;

/**
 * Mirrors `packages/backend/src/search/search.service.ts`'s `search()` result
 * shape (read from source per the P6 plan, not guessed) — a doc-result and a
 * post-result share this same flattened shape; `postTitle` is only present
 * for the latter. `moduleType` can be `'custom'` for custom-module hits;
 * `customModuleId`/`customModuleLabel` are only present in that case and are
 * enough to open the document (viewer) or build its Atlas deep link.
 */
export const AtlasSearchResultSchema = z.object({
  id: z.string(),
  moduleType: ModuleTypeOrCustomSchema,
  name: z.string(),
  postTitle: z.string().optional(),
  sessionNumber: z.number().nullable().optional(),
  entryPlainText: z.string().optional(),
  imageUrl: z.string().optional(),
  tags: z.array(z.string()),
  category: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  updatedAt: z.string().optional(),
  isPinned: z.boolean().optional(),
  readAccess: z.array(z.string()).optional(),
  customModuleId: z.string().optional(),
  customModuleLabel: z.string().optional(),
});
export type AtlasSearchResult = z.infer<typeof AtlasSearchResultSchema>;

export const AtlasSearchResponseSchema = z.object({
  data: z.array(AtlasSearchResultSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number(),
});
export type AtlasSearchResponse = z.infer<typeof AtlasSearchResponseSchema>;

/** Mirrors quest.schema.ts's `status` enum (read from source, not guessed, see P7 plan). */
export const AtlasQuestStatusSchema = z.enum(['open', 'completed', 'failed']);
export type AtlasQuestStatus = z.infer<typeof AtlasQuestStatusSchema>;

/**
 * Mirrors `foundry-user-documents.service.ts`'s `listQuests()`/`toQuestDto()`.
 * Atlas quests have no dedicated `objectives`/`locationIds`/`characterIds`/
 * `parentQuestId` fields (checked against the real schema) — `characterIds`/
 * `locationIds` here are recovered from the quest's own mentions server-side,
 * and `parentId` is the same generic tree field every module type has.
 */
export const AtlasQuestSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: AtlasQuestStatusSchema,
  category: z.string().nullable(),
  parentId: z.string().nullable(),
  tags: z.array(z.string()),
  entryPlainText: z.string(),
  isGmOnly: z.boolean(),
  characterIds: z.array(z.string()),
  locationIds: z.array(z.string()),
  /** Not sent by the backend yet; see the quest tracker's selection rule. */
  isPinned: z.boolean().optional(),
  updatedAt: z.string(),
  createdAt: z.string(),
});
export type AtlasQuest= z.infer<typeof AtlasQuestSchema>;

export const AtlasQuestRefSchema = z.object({
  id: z.string(),
  name: z.string(),
});
export type AtlasQuestRef = z.infer<typeof AtlasQuestRefSchema>;

export const AtlasQuestsResponseSchema = z.object({
  quests: z.array(AtlasQuestSchema),
  refs: z.object({
    characters: z.array(AtlasQuestRefSchema),
    locations: z.array(AtlasQuestRefSchema),
  }),
  /** Deprecated: the client reads the module name from /foundry/me now; still sent by the backend for older clients and still validated here. */
  moduleLabel: z.object({ de: z.string(), en: z.string() }).optional(),
});
export type AtlasQuestsResponse = z.infer<typeof AtlasQuestsResponseSchema>;

/**
 * Per-campaign module settings as `GET /foundry/me` is expected to send them
 * (all fields optional: an older backend sends none). `label` and `icon` are
 * the already resolved effective values. `type` stays a plain string so a new
 * Atlas module type never invalidates the whole response.
 */
export const AtlasModuleSettingSchema = z.object({
  type: z.string(),
  label: z.object({ de: z.string(), en: z.string() }),
  icon: z.string().optional(),
});
export type AtlasModuleSetting = z.infer<typeof AtlasModuleSettingSchema>;

export const AtlasCustomModuleSchema = z.object({
  id: z.string(),
  label: z.string(),
  icon: z.string().optional(),
});
export type AtlasCustomModule = z.infer<typeof AtlasCustomModuleSchema>;

export const AtlasModuleSettingsSchema = z.object({
  enabledModuleTypes: z.array(z.string()).optional(),
  modules: z.array(AtlasModuleSettingSchema).optional(),
  customModules: z.array(AtlasCustomModuleSchema).optional(),
});
export type AtlasModuleSettings = z.infer<typeof AtlasModuleSettingsSchema>;

/**
 * Mirrors `messages/messages.service.ts`'s `MessageDto` (read from source,
 * not guessed — P8 plan). `senderName` is deliberately absent: the Messages
 * API never returns it (only `senderId`), and P8 doesn't add a users-lookup
 * endpoint for it — the center shows subject/body only.
 */
export const AtlasMessageSchema = z.object({
  id: z.string(),
  campaignId: z.string(),
  senderId: z.string(),
  recipientId: z.string(),
  type: z.enum(['message', 'notification']),
  subject: z.string().optional(),
  body: z.string(),
  bodyPlainText: z.string().optional(),
  documentId: z.string().optional(),
  documentModuleType: ModuleTypeOrCustomSchema.optional(),
  documentName: z.string().optional(),
  documentImageUrl: z.string().optional(),
  /** Caption the game master gave a shared media item; the handout window's title. */
  mediaCaption: z.string().optional(),
  customModuleId: z.string().optional(),
  targetCategoryId: z.string().optional(),
  channels: z.array(z.string()),
  /** Mirrors Atlas' `NotificationKind` (shared message.types.ts). Kinds without a document fall back to the campaign dashboard when opened. */
  kind: z.enum([
    'gm-announcement',
    'document-new',
    'document-updated',
    'document-media',
    'support-ticket',
    'diary-invite',
    'diary-entry',
    'agent-content',
  ]),
  folder: z.string(),
  customFolderId: z.string().optional(),
  isRead: z.boolean(),
  readAt: z.string().optional(),
  dismissedFromSlider: z.boolean().optional(),
  isSenderCopy: z.boolean().optional(),
  trashedAt: z.string().optional(),
  createdAt: z.string(),
});
export type AtlasMessage = z.infer<typeof AtlasMessageSchema>;

export const AtlasUnreadCountSchema = z.object({
  count: z.number(),
});
export type AtlasUnreadCount = z.infer<typeof AtlasUnreadCountSchema>;
