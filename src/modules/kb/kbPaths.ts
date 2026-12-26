import { Routes } from '@/routes/routes';
import { generateSafePath } from '@/utils/pathEncoding';

/**
 * Path to an entry or a top-level category
 */
export const kbPagePath = (slug: string) =>
  generateSafePath(Routes.KB_PAGE, { '*': slug });
