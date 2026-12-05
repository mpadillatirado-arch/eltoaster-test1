-- Same rule as the Unsplash and Pexels indexes: a Pixabay photo may appear on
-- one blog post per language. Pixabay photos are self-hosted as
-- /blog/pixabay-<id>.jpg, so the id in the file name identifies the photo.

create unique index if not exists blog_posts_pixabay_photo_once
  on public.blog_posts (lang, (substring(image_url from '/blog/pixabay-([0-9]+)')))
  where image_url like '%/blog/pixabay-%';
