"use client";

import React, { useContext, useEffect, useState } from "react";

import { GoDatabase } from "react-icons/go";

import {
  DropdownMenuGroup,
  DropdownMenuItem,
} from "@radix-ui/react-dropdown-menu";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { ConversationContext } from "../../contexts/ConversationContext";
import { CollectionContext } from "../../contexts/CollectionContext";

const CollectionSelection: React.FC = () => {
  const {
    triggerAllCollections,
    toggleCollectionEnabled,
    conversations,
    currentConversation,
  } = useContext(ConversationContext);

  const { collections } = useContext(CollectionContext);

  const [selections, setSelections] = useState<{ [key: string]: boolean }>({});
  const [modified, setModified] = useState(false);

  useEffect(() => {
    const enabled_collections =
      conversations.find((c) => c.id === currentConversation)
        ?.enabled_collections || {};

    // Allow all non-system collections (even if not preprocessed yet)
    const allowedCollectionNames = new Set(
      collections
        .filter(
          (col) =>
            !col.name.startsWith("EllyXeum_CONFIG__") &&
            !col.name.startsWith("EllyXeum_TREES__") &&
            !col.name.startsWith("EllyXeum_METADATA__")
        )
        .map((col) => col.name)
    );

    const allowedSelections = Object.fromEntries(
      Object.entries(enabled_collections).filter(([name]) =>
        allowedCollectionNames.has(name)
      )
    );

    setSelections(allowedSelections);
  }, [conversations, currentConversation, collections]);

  useEffect(() => {
    const allTrue = Object.values(selections).every((value) => value === true);
    setModified(!allTrue);
  }, [selections]);

  if (!currentConversation) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={"icon"}>
          <GoDatabase
            className={`${modified ? "text-alt_color_b" : "text-primary"}`}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel className="text-secondary">
          Select Data Sources
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup className="flex gap-2">
          <DropdownMenuItem className="flex flex-grow">
            <Button
              onClick={() => triggerAllCollections(currentConversation, true)}
              variant="ghost"
              size={"sm"}
              className="w-full flex-grow"
            >
              Select All
            </Button>
          </DropdownMenuItem>
          <DropdownMenuItem className="flex flex-grow">
            <Button
              onClick={() => triggerAllCollections(currentConversation, false)}
              variant="ghost"
              size={"sm"}
              className="w-full flex-grow"
            >
              Deselect All
            </Button>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {Object.entries(selections)
          .filter(
            ([key]) =>
              !key.startsWith("EllyXeum_CONFIG__") &&
              !key.startsWith("EllyXeum_TREES__")
          )
          .map(([key, value]) => (
          <DropdownMenuCheckboxItem
            checked={value}
            onCheckedChange={() =>
              toggleCollectionEnabled(key, currentConversation)
            }
            className="flex items-center justify-start gap-4"
            key={key}
            onSelect={(event) => {
              // Some environments may call onSelect without an event
              if (event && typeof event.preventDefault === "function") {
                event.preventDefault();
              }
            }}
          >
            <p
              className={`${value ? "text-primary" : "text-secondary"} text-xs`}
            >
              {key}
            </p>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default CollectionSelection;
