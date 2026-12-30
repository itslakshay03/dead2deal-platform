import { useEffect } from 'react';

/**
 * Sets the page title and description for the page that calls it, and puts the previous ones
 * back when it unmounts. Every page in this app is client-rendered, so without this the tab and
 * the search result snippet stay on the landing page's wording for every URL.
 */
export function usePageMeta({ title, description }) {
  useEffect(() => {
    const previousTitle = document.title;
    const tag = document.querySelector('meta[name="description"]');
    const previousDescription = tag ? tag.getAttribute('content') : null;

    if (title) document.title = title;
    if (description && tag) tag.setAttribute('content', description);

    return () => {
      document.title = previousTitle;
      if (tag && previousDescription !== null) tag.setAttribute('content', previousDescription);
    };
  }, [title, description]);
}

export default usePageMeta;
