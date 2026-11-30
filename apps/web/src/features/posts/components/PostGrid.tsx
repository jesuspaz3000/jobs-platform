import Box from '@mui/material/Box';
import type { PostSummary } from '@jobs/contracts';
import PostCard from './PostCard';

/** Grilla de tarjetas: 1 columna en el celular, hasta 3 en la computadora. */
export default function PostGrid({ posts }: { posts: PostSummary[] }) {
  return (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' } }}>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
    </Box>
  );
}
