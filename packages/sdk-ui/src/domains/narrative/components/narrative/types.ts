/**
 * Sentiment badge shown next to a narrative insight.
 */
export type NarrativeInsightStatus = 'positive' | 'negative' | 'neutral';

/**
 * A single metric insight rendered as a status card below the overview.
 * @sisenseInternal
 */
export type NarrativeInsight = {
  /** Sentiment classification, resolved upstream — never derived from `text`. */
  status: NarrativeInsightStatus;
  /** Insight sentence. Supports `**bold**` and nothing else. */
  text: string;
};

/**
 * Narrative payload the widget renders.
 * @remarks
 * View model owned by the UI. Anything fetched from a service is mapped into this type by a single
 * transformer, so a contract change stays confined to that transformer.
 * @sisenseInternal
 */
export type NarrativeData = {
  /** Summary paragraph. Supports `**bold**` and nothing else. */
  overview: string;
  /**
   * Insights, drawn three to a row. An empty list is valid and renders the overview alone — that is the
   * low-density output, not a degraded state.
   */
  readonly insights: readonly NarrativeInsight[];
  /** Generation timestamp as ISO 8601 UTC. Formatted for display using the application locale. */
  generatedAt: string;
  /**
   * Text for the copy action, formatting preserved. Assembled by the mapping — the wire shape has no
   * copy-text field — and never read by the renderer.
   */
  copyText: string;
};

/**
 * Lets a figure that the text links to its source widget, `[**$5.9M**](widget:<target>)`, act as a
 * way to that widget.
 * @remarks
 * Supplied by the host that knows the widgets on the page. Without it a linked figure renders as
 * plain bold text. `target` is the link's text after `widget:` as received.
 */
export type NarrativeWidgetLinks = {
  /** Name of the widget behind `target`, or `undefined` when that widget is not on the page. */
  getWidgetTitle: (target: string) => string | undefined;
  /** Called when a figure whose widget is on the page is clicked. */
  onWidgetLinkClick: (target: string) => void;
};

/**
 * Distinguishes the failure kinds by whether another attempt could help: only `failed` offers a retry;
 * `no-data` and `quota-exceeded` show no action at all.
 */
export type NarrativeErrorKind = 'no-data' | 'failed' | 'quota-exceeded';

/**
 * Everything the widget can display, as mutually exclusive alternatives.
 */
export type NarrativeState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: NarrativeData }
  | { status: 'error'; kind: NarrativeErrorKind };

/**
 * Props for the dashboard narrative widget body.
 * @remarks
 * Covers the content area only. The surrounding container and header — title, three-dot menu, the copy
 * action — belong to the host widget.
 */
export type NarrativeProps = {
  /** What to render. */
  state: NarrativeState;
  /**
   * Set when the AI allowance is close to being used up or fully spent, which surfaces a warning
   * alongside the primary action.
   * @remarks
   * Presence alone means "show it" — the threshold belongs to the caller. Accompanies the idle and
   * ready states rather than replacing them. `exceeded` marks the allowance as fully spent, which
   * disables the regenerate action; with no narrative to keep on screen the caller uses the
   * `quota-exceeded` error kind instead.
   */
  quotaWarning?: { usagePercentage: number; exceeded?: boolean };
  /**
   * Whether the idle state suggests adding AI context, with an arrow up to the host header's
   * three-dot menu, where the AI context option lives. Defaults to `false`.
   * @remarks
   * The arrow keeps a fixed distance from the right edge, matching Fusion's widget header. Drawn
   * only with the actions and only while the widget is at least 650 px wide; who sees it and for
   * how long belongs to the caller.
   */
  aiContextHint?: boolean;
  /**
   * Turns figures linked to their source widget into interactive metrics: hovering one names the
   * widget, clicking it reports the link. Without it they render as plain bold text.
   */
  widgetLinks?: NarrativeWidgetLinks;
  /** Requests generation. Fired by the primary action wherever one is offered. */
  onGenerate?: () => void;
  /**
   * Whether the loading state draws the SDK's loading overlay. Defaults to `true`. A host that
   * supplies the widget chrome (Fusion, `containerless`) shows its own loading treatment over the
   * whole widget, so it passes `false` to avoid two indicators.
   */
  showLoadingOverlay?: boolean;
  /**
   * Whether the generate, regenerate and retry actions are drawn. Defaults to `true`. A rendering
   * nobody interacts with, such as an export, passes `false`.
   */
  showActions?: boolean;
  /**
   * Called with the height the content needs to show without scrolling, in pixels — the design's
   * paddings included — whenever it changes. Not called while loading, so a host sizing the widget
   * by it keeps the previous height until the next state arrives.
   */
  onNaturalHeightChange?: (height: number) => void;
};
