// Dead2Deal — category definitions, read from the one list the server also uses.
//
// The marketplace filters and the listing form each had their own copy: the server accepted
// thirteen categories while the filter chips offered ten, so live listings in "Construction &
// Infrastructure" and "IT Equipment" could not be filtered at all. Both now read
// shared/categories.json, so a category added there appears in the form, the filters and the API.
import sharedCategories from '../../shared/categories.json';

const slugify = (name) => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const categories = sharedCategories.map((category) => ({
  id: slugify(category.name),
  name: category.name,
  icon: category.icon,
  slug: slugify(category.name),
  description: category.description,
}));

export const categoryNames = categories.map((category) => category.name);

export default categories;
