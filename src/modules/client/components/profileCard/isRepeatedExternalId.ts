import { ExternalIdentifier } from '@/types/gqlTypes';

// Configured ID types all share one `type`, so the label tells them apart
export const isRepeatedExternalId = (
  externalIds: ExternalIdentifier[],
  index: number
): boolean =>
  index > 0 &&
  externalIds[index - 1].type === externalIds[index].type &&
  externalIds[index - 1].label === externalIds[index].label;
