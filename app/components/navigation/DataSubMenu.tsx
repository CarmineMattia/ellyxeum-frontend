"use client";

import React, { useContext } from "react";
import { TbPackageImport } from "react-icons/tb";
import { useSearchParams } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";

import { MdOutlineSpaceDashboard } from "react-icons/md";

import { RouterContext } from "../contexts/RouterContext";

const DataSubMenu: React.FC = () => {
  const { changePage, currentPage } = useContext(RouterContext);
  const searchParams = useSearchParams();
  const isImportMode = searchParams.get("import") === "true";

  const toDashboard = () => {
    changePage("data", {}, true);
  };

  return (
    <SidebarGroup>
      <SidebarGroupLabel>
        <p>Data</p>
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenuItem className="list-none" key={"dashboard"}>
          <SidebarMenuButton
            variant={currentPage === "data" && !isImportMode ? "active" : "default"}
            onClick={toDashboard}
          >
            <MdOutlineSpaceDashboard />
            <p>Dashboard</p>
          </SidebarMenuButton>
          <SidebarMenuButton 
            variant={currentPage === "data" && isImportMode ? "active" : "default"}
            onClick={() => changePage("data", { import: true }, true)}
          >
            <TbPackageImport />
            <p>Import Data</p>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarGroupContent>
    </SidebarGroup>
  );
};

export default DataSubMenu;
