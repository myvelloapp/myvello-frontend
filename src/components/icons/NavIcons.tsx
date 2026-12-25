import React from "react";
import {
  Widget5Icon as Widget5Linear,
  CarIcon as CarLinear,
  WalletMoneyIcon as WalletMoneyLinear,
  RefreshCircleIcon as RefreshCircleLinear,
  FolderSecurityIcon as FolderSecurityLinear,
  UsersGroupRoundedIcon as UsersGroupRoundedLinear,
  BellIcon as BellLinear,
  SettingsMinimalisticIcon as SettingsMinimalisticLinear,
  HistoryIcon as HistoryLinear,
} from "@solar-icons/react/linear";
import {
  Widget5Icon as Widget5BoldDuotone,
  CarIcon as CarBoldDuotone,
  WalletMoneyIcon as WalletMoneyBoldDuotone,
  RefreshCircleIcon as RefreshCircleBoldDuotone,
  FolderSecurityIcon as FolderSecurityBoldDuotone,
  UsersGroupRoundedIcon as UsersGroupRoundedBoldDuotone,
  BellIcon as BellBoldDuotone,
  SettingsMinimalisticIcon as SettingsMinimalisticBoldDuotone,
  HistoryIcon as HistoryBoldDuotone,
} from "@solar-icons/react/bold-duotone";

type IconProps = { className?: string };

/**
 * Unified Solar Icons nav icon system for MyVello:
 * - Inactive: crisp `linear` (1.5px rounded stroke)
 * - Active: premium `bold-duotone` (inherits each module's active `currentColor` theme automatically)
 */
function makeNavIcon(
  LinearIcon: React.ComponentType<{ className?: string; strokeWidth?: number }>,
  ActiveIcon: React.ComponentType<{ className?: string }>
) {
  return {
    Outline: ({ className }: IconProps) => (
      <LinearIcon className={className} strokeWidth={1.65} />
    ),
    Active: ({ className }: IconProps) => <ActiveIcon className={className} />,
  };
}

export const NavDashboardIcon = makeNavIcon(Widget5Linear, Widget5BoldDuotone);
export const NavGarageIcon = makeNavIcon(CarLinear, CarBoldDuotone);
export const NavEmiIcon = makeNavIcon(WalletMoneyLinear, WalletMoneyBoldDuotone);
export const NavSubscriptionsIcon = makeNavIcon(
  RefreshCircleLinear,
  RefreshCircleBoldDuotone
);
export const NavDocumentsIcon = makeNavIcon(
  FolderSecurityLinear,
  FolderSecurityBoldDuotone
);
export const NavGroupsIcon = makeNavIcon(
  UsersGroupRoundedLinear,
  UsersGroupRoundedBoldDuotone
);
export const NavRemindersIcon = makeNavIcon(BellLinear, BellBoldDuotone);
export const NavSettingsIcon = makeNavIcon(
  SettingsMinimalisticLinear,
  SettingsMinimalisticBoldDuotone
);
export const NavHistoryIcon = makeNavIcon(HistoryLinear, HistoryBoldDuotone);
