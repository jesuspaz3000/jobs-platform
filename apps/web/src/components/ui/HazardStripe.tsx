import Box from '@mui/material/Box';

// Cinta de seguridad amarilla/negra (clase .hazard-stripe en globals.css).
export default function HazardStripe({ height = 10 }: { height?: number }) {
  return <Box aria-hidden className="hazard-stripe" sx={{ height }} />;
}
