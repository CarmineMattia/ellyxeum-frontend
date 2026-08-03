"use client";

import React from "react";
import { useTheme } from "../contexts/ThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { IoColorPaletteOutline } from "react-icons/io5";
import { FaMoon, FaSun } from "react-icons/fa";
import { GiRetroController } from "react-icons/gi";
import { RiRobot2Line } from "react-icons/ri";

const ThemeToggle: React.FC = () => {
  const { theme, setTheme, themes } = useTheme();

  const getThemeIcon = (themeName: string) => {
    switch (themeName) {
      case "dark":
        return <FaMoon />;
      case "light":
        return <FaSun />;
      case "retro":
        return <GiRetroController />;
      case "cyberpunk":
        return <RiRobot2Line />;
      default:
        return <IoColorPaletteOutline />;
    }
  };

  const getThemeLabel = (themeName: string) => {
    return themeName.charAt(0).toUpperCase() + themeName.slice(1);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton>
          {getThemeIcon(theme)}
          <span>Theme: {getThemeLabel(theme)}</span>
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="start">
        {themes.map((themeName) => (
          <DropdownMenuItem
            key={themeName}
            onClick={() => setTheme(themeName)}
            className={theme === themeName ? "bg-accent text-accent-foreground" : ""}
          >
            {getThemeIcon(themeName)}
            <span>{getThemeLabel(themeName)}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ThemeToggle;
