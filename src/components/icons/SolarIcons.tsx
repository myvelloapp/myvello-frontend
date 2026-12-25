import React from "react";
export { Calendar, MoreHorizontal, Plus, Smartphone } from "lucide-react";
import {
  AddCircleIcon,
  AltArrowDownIcon,
  AltArrowLeftIcon,
  AltArrowRightIcon,
  ArchiveDownIcon,
  ArchiveMinimalisticIcon,
  ArchiveUpIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowRightUpIcon,
  BillIcon,
  BillListIcon,
  CameraIcon,
  CheckCircleIcon,
  CheckIcon,
  CheckReadIcon,
  CloseIcon,
  CopyIcon,
  CropIcon,
  DownloadMinimalisticIcon,
  EyeClosedIcon,
  EyeIcon,
  HamburgerMenuIcon,
  InfiniteIcon,
  KeyMinimalisticIcon,
  LinkMinimalistic2Icon,
  LinkMinimalisticIcon,
  ListIcon,
  Logout2Icon,
  MagnifierIcon,
  MagnifierZoomInIcon,
  MagnifierZoomOutIcon,
  MaximizeSquareMinimalisticIcon,
  MinusIcon,
  PaperclipIcon,
  Pen2Icon,
  PenNewSquareIcon,
  PercentIcon,
  PrinterIcon,
  RefreshIcon,
  RotateAnticlockwiseIcon,
  RotateClockwiseIcon,
  ScannerIcon,
  SendSquareIcon,
  ShareIcon,
  SquareTopDownIcon,
  TrashBinMinimalisticIcon,
  Tuning2Icon,
  UploadMinimalisticIcon,
  UsersGroupRoundedIcon,
} from "@solar-icons/react/linear";
import {
  BankIcon,
  BellIcon,
  BellOffIcon,
  BicycleIcon,
  BoltIcon,
  Book2Icon,
  Buildings2Icon,
  CardIcon,
  CarIcon,
  CaseMinimalisticIcon,
  Chart2Icon,
  ChatRoundDotsIcon,
  ClockCircleIcon,
  CloseCircleIcon,
  CoinsIcon,
  CrownIcon,
  DangerCircleIcon,
  DangerTriangleIcon,
  DeliveryIcon,
  DocumentTextIcon,
  FileRemoveIcon,
  GalleryIcon,
  GasStationIcon,
  GlobalIcon,
  GraphUpIcon,
  HandHeartIcon,
  HeartIcon,
  HeartPulseIcon,
  HistoryIcon,
  Home2Icon,
  LayersIcon,
  LetterIcon,
  LockKeyholeIcon,
  MagicWand3Icon,
  MapPointIcon,
  MedalRibbonStarIcon,
  PauseCircleIcon,
  PlayCircleIcon,
  RefreshCircleIcon,
  SettingsMinimalisticIcon,
  ShieldCheckIcon,
  ShieldIcon,
  SmileCircleIcon,
  SparklesIcon,
  SquareAcademicCapIcon,
  UserIcon,
  UserMinusIcon,
  UserPlusIcon,
  WalletMoneyIcon,
  Widget2Icon,
  Widget5Icon,
  HashtagIcon,
  WrenchIcon,
} from "@solar-icons/react/bold-duotone";

export interface SolarIconProps {
  className?: string;
  size?: number | string;
  strokeWidth?: number | string;
  style?: React.CSSProperties;
  fill?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

type SolarComponent = React.ComponentType<{
  className?: string;
  size?: number | string;
  strokeWidth?: number;
  style?: React.CSSProperties;
  "aria-hidden"?: boolean | "true" | "false";
}>;

function wrapLinear(Icon: SolarComponent, defaultStroke = 1.65) {
  const Wrapped = ({
    className,
    size,
    strokeWidth,
    style,
    "aria-hidden": ariaHidden = true,
  }: SolarIconProps) => {
    const sw =
      typeof strokeWidth === "number"
        ? strokeWidth
        : typeof strokeWidth === "string"
        ? Number(strokeWidth) || defaultStroke
        : defaultStroke;
    return (
      <Icon
        className={className}
        size={size}
        strokeWidth={sw}
        style={style}
        aria-hidden={ariaHidden}
      />
    );
  };
  return Wrapped;
}

function wrapDuotone(Icon: SolarComponent) {
  const Wrapped = ({
    className,
    size,
    style,
    "aria-hidden": ariaHidden = true,
  }: SolarIconProps) => (
    <Icon
      className={className}
      size={size}
      style={style}
      aria-hidden={ariaHidden}
    />
  );
  return Wrapped;
}

/** Smooth symmetrical circular spinner matching Solar 1.75px rounded stroke weight. */
export function Loader2({
  className,
  size,
  style,
  "aria-hidden": ariaHidden = true,
}: SolarIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden={ariaHidden}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.22"
      />
      <path
        d="M12 3a9 9 0 0 1 9 9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ─── Linear (sharp micro-UI, actions, directional controls) ─── */
export const Archive = wrapLinear(ArchiveMinimalisticIcon);
export const ArchiveRestore = wrapLinear(ArchiveUpIcon);
export const ArrowLeft = wrapLinear(ArrowLeftIcon);
export const ArrowRight = wrapLinear(ArrowRightIcon);
export const ArrowUpRight = wrapLinear(ArrowRightUpIcon);
export const Camera = wrapLinear(CameraIcon);
export const Check = wrapLinear(CheckIcon, 2);
export const CheckCircle2 = wrapLinear(CheckCircleIcon);
export const CheckCheck = wrapLinear(CheckReadIcon, 1.85);
export const ChevronDown = wrapLinear(AltArrowDownIcon, 1.85);
export const ChevronLeft = wrapLinear(AltArrowLeftIcon, 1.85);
export const ChevronRight = wrapLinear(AltArrowRightIcon, 1.85);
export const Copy = wrapLinear(CopyIcon);
export const Crop = wrapLinear(CropIcon);
export const Download = wrapLinear(DownloadMinimalisticIcon);
export const Edit2 = wrapLinear(Pen2Icon);
export const ExternalLink = wrapLinear(SquareTopDownIcon);
export const Eye = wrapLinear(EyeIcon);
export const EyeOff = wrapLinear(EyeClosedIcon);
export const Infinity = wrapLinear(InfiniteIcon);
export const KeyRound = wrapLinear(KeyMinimalisticIcon);
export const LayoutList = wrapLinear(ListIcon);
export const Link = wrapLinear(LinkMinimalisticIcon);
export const Link2 = wrapLinear(LinkMinimalistic2Icon);
export const LogOut = wrapLinear(Logout2Icon);
export const Maximize2 = wrapLinear(MaximizeSquareMinimalisticIcon);
export const Menu = wrapLinear(HamburgerMenuIcon, 1.85);
export const Minus = wrapLinear(MinusIcon, 2);
export const Paperclip = wrapLinear(PaperclipIcon);
export const Pencil = wrapLinear(PenNewSquareIcon);
export const Percent = wrapLinear(PercentIcon);
export const PlusCircle = wrapLinear(AddCircleIcon);
export const Printer = wrapLinear(PrinterIcon);
export const Receipt = wrapLinear(BillIcon);
export const ReceiptText = wrapLinear(BillListIcon);
export const RefreshCw = wrapLinear(RefreshIcon);
export const RotateCcw = wrapLinear(RotateAnticlockwiseIcon);
export const RotateCw = wrapLinear(RotateClockwiseIcon);
export const ScanLine = wrapLinear(ScannerIcon);
export const Search = wrapLinear(MagnifierIcon);
export const Send = wrapLinear(SendSquareIcon);
export const Share2 = wrapLinear(ShareIcon);
export const SlidersHorizontal = wrapLinear(Tuning2Icon);
export const Trash2 = wrapLinear(TrashBinMinimalisticIcon);
export const Upload = wrapLinear(UploadMinimalisticIcon);
export const Users = wrapLinear(UsersGroupRoundedIcon);
export const X = wrapLinear(CloseIcon, 1.9);
export const ZoomIn = wrapLinear(MagnifierZoomInIcon);
export const ZoomOut = wrapLinear(MagnifierZoomOutIcon);
export const ArchiveDown = wrapLinear(ArchiveDownIcon);

/* ─── Bold Duotone (rich semantic, status, module & category icons) ─── */
export const AlertCircle = wrapDuotone(DangerCircleIcon);
export const AlertTriangle = wrapDuotone(DangerTriangleIcon);
export const Award = wrapDuotone(MedalRibbonStarIcon);
export const Baby = wrapDuotone(SmileCircleIcon);
export const BarChart3 = wrapDuotone(Chart2Icon);
export const Bell = wrapDuotone(BellIcon);
export const BellOff = wrapDuotone(BellOffIcon);
export const Bike = wrapDuotone(BicycleIcon);
export const BookOpen = wrapDuotone(Book2Icon);
export const Briefcase = wrapDuotone(CaseMinimalisticIcon);
export const Building2 = wrapDuotone(Buildings2Icon);
export const Car = wrapDuotone(CarIcon);
export const Clock = wrapDuotone(ClockCircleIcon);
export const Coins = wrapDuotone(CoinsIcon);
export const CreditCard = wrapDuotone(CardIcon);
export const Crown = wrapDuotone(CrownIcon);
export const FileText = wrapDuotone(DocumentTextIcon);
export const FileWarning = wrapDuotone(FileRemoveIcon);
export const Fuel = wrapDuotone(GasStationIcon);
export const Globe = wrapDuotone(GlobalIcon);
export const GraduationCap = wrapDuotone(SquareAcademicCapIcon);
export const Grid2X2 = wrapDuotone(Widget2Icon);
export const Hash = wrapDuotone(HashtagIcon);
export const Heart = wrapDuotone(HeartIcon);
export const HeartHandshake = wrapDuotone(HandHeartIcon);
export const HeartPulse = wrapDuotone(HeartPulseIcon);
export const History = wrapDuotone(HistoryIcon);
export const Home = wrapDuotone(Home2Icon);
export const Image = wrapDuotone(GalleryIcon);
export const Landmark = wrapDuotone(BankIcon);
export const Layers = wrapDuotone(LayersIcon);
export const LayoutGrid = wrapDuotone(Widget5Icon);
export const Lock = wrapDuotone(LockKeyholeIcon);
export const MapPin = wrapDuotone(MapPointIcon);
export const Mail = wrapDuotone(LetterIcon);
export const MessageCircle = wrapDuotone(ChatRoundDotsIcon);
export const PauseCircle = wrapDuotone(PauseCircleIcon);
export const PlayCircle = wrapDuotone(PlayCircleIcon);
export const Repeat = wrapDuotone(RefreshCircleIcon);
export const Settings = wrapDuotone(SettingsMinimalisticIcon);
export const Shield = wrapDuotone(ShieldIcon);
export const ShieldCheck = wrapDuotone(ShieldCheckIcon);
export const Sparkles = wrapDuotone(SparklesIcon);
export const TrendingUp = wrapDuotone(GraphUpIcon);
export const Truck = wrapDuotone(DeliveryIcon);
export const User = wrapDuotone(UserIcon);
export const UserMinus = wrapDuotone(UserMinusIcon);
export const UserPlus = wrapDuotone(UserPlusIcon);
export const Wallet = wrapDuotone(WalletMoneyIcon);
export const Wand2 = wrapDuotone(MagicWand3Icon);
export const Wrench = wrapDuotone(WrenchIcon);
export const XCircle = wrapDuotone(CloseCircleIcon);
export const Zap = wrapDuotone(BoltIcon);

export type LucideIcon = React.ComponentType<SolarIconProps>;
