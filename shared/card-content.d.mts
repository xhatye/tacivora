export type RichCardNode = {
  type: string;
  text?: string;
  attrs?: {level?: number; start?: number};
  marks?: {type: string}[];
  content?: RichCardNode[];
};
export function normalizeCardDocument(document: unknown): RichCardNode;
export function plainCardDocument(text: string): RichCardNode;
export function richCardText(node: RichCardNode): string;
export function cardBody(previous: {content?: unknown; richContent?: unknown}, body: {content?: unknown; richContent?: unknown}): {
  content: string; richContent: RichCardNode | null;
};
