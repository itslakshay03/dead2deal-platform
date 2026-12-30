import { useLocation } from 'react-router-dom';
import { usePageMeta } from './usePageMeta';
import { titleForPath } from '../content/pageTitles';

/**
 * Sets the document title from the route, for the signed-in area.
 *
 * The signed-in pages share two layouts and there are more than twenty of them, so the title is
 * resolved once in the layout instead of in every page. Public pages keep setting their own,
 * because they are the ones search engines see.
 */
export function useRouteTitle() {
  const { pathname } = useLocation();
  const match = titleForPath(pathname);
  // Public pages set their own title; this only speaks for the signed-in area.
  usePageMeta({ title: match?.title, description: match?.description });
}

export default useRouteTitle;
