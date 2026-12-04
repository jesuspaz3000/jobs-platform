import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { TRADE_GROUPS, TRADES, type TradeGroup } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { TRADE_ICONS } from '@/components/ui/trade-icons';
import SectionHeading from './SectionHeading';

const GROUP_ORDER: TradeGroup[] = ['OBRA', 'ESPECIALIDAD', 'PROFESIONAL'];

export default function TradesSection() {
  return (
    <Box component="section" id="trades" sx={{ py: { xs: 7, md: 10 }, bgcolor: 'background.paper', scrollMarginTop: 72 }}>
      <Container maxWidth="lg">
        <SectionHeading
          eyebrow="Oficios"
          title="Encuentra a quien necesitas"
          subtitle="Desde ayudantes y operarios hasta ingenieros y arquitectos. Toca un oficio para ver quién está disponible."
        />

        {GROUP_ORDER.map((group) => (
          <Box key={group} sx={{ mt: 5 }}>
            <Typography variant="h6" sx={{ mb: 2, color: 'text.secondary', textTransform: 'uppercase' }}>
              {TRADE_GROUPS[group]}
            </Typography>
            <Grid container spacing={1.5}>
              {TRADES.filter((t) => t.group === group).map((trade) => (
                <Grid key={trade.slug} size={{ xs: 6, sm: 4, md: 3 }}>
                  <Paper
                    component={Link}
                    href={`${routes.workers}?trade=${trade.slug}`}
                    variant="outlined"
                    sx={{
                      p: 2,
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      textDecoration: 'none',
                      color: 'text.primary',
                      transition: 'border-color .15s, transform .15s, box-shadow .15s',
                      '&:hover': { borderColor: 'primary.main', transform: 'translateY(-2px)', boxShadow: 2 },
                      '&:hover .trade-icon': { bgcolor: 'primary.main', color: 'primary.contrastText' },
                    }}
                  >
                    <Box
                      className="trade-icon"
                      sx={{
                        flexShrink: 0,
                        width: 42,
                        height: 42,
                        borderRadius: 1.5,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: 'background.default',
                        color: 'secondary.main',
                        transition: 'background-color .15s, color .15s',
                      }}
                    >
                      {TRADE_ICONS[trade.slug]}
                    </Box>
                    <Typography sx={{ fontWeight: 600, lineHeight: 1.2 }}>{trade.name}</Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Box>
        ))}
      </Container>
    </Box>
  );
}
