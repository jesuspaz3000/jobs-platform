import type { ReactElement } from 'react';
import type { TradeSlug } from '@jobs/contracts';
import AgricultureIcon from '@mui/icons-material/Agriculture';
import ArchitectureIcon from '@mui/icons-material/Architecture';
import CarpenterIcon from '@mui/icons-material/Carpenter';
import ConstructionIcon from '@mui/icons-material/Construction';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ElectricalServicesIcon from '@mui/icons-material/ElectricalServices';
import EngineeringIcon from '@mui/icons-material/Engineering';
import FormatPaintIcon from '@mui/icons-material/FormatPaint';
import GridOnIcon from '@mui/icons-material/GridOn';
import GroupsIcon from '@mui/icons-material/Groups';
import HandymanIcon from '@mui/icons-material/Handyman';
import HardwareIcon from '@mui/icons-material/Hardware';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import PersonIcon from '@mui/icons-material/Person';
import PlumbingIcon from '@mui/icons-material/Plumbing';
import SquareFootIcon from '@mui/icons-material/SquareFoot';
import StraightenIcon from '@mui/icons-material/Straighten';
import ViewQuiltIcon from '@mui/icons-material/ViewQuilt';
import WindowIcon from '@mui/icons-material/Window';
import WorkIcon from '@mui/icons-material/Work';

// Ícono representativo de cada oficio (landing, perfil, filtros y tarjetas de avisos).
export const TRADE_ICONS: Record<TradeSlug, ReactElement> = {
  'maestro-de-obra': <EngineeringIcon />,
  operario: <HandymanIcon />,
  oficial: <WorkIcon />,
  ayudante: <PersonIcon />,
  albanil: <DashboardIcon />,
  fierrero: <HardwareIcon />,
  encofrador: <CarpenterIcon />,
  electricista: <ElectricalServicesIcon />,
  gasfitero: <PlumbingIcon />,
  soldador: <LocalFireDepartmentIcon />,
  pintor: <FormatPaintIcon />,
  enchapador: <GridOnIcon />,
  drywall: <ViewQuiltIcon />,
  carpintero: <CarpenterIcon />,
  vidriero: <WindowIcon />,
  'operador-maquinaria': <AgricultureIcon />,
  'ingeniero-civil': <SquareFootIcon />,
  arquitecto: <ArchitectureIcon />,
  topografo: <StraightenIcon />,
  contratista: <GroupsIcon />,
};

export const DEFAULT_TRADE_ICON = <ConstructionIcon />;
