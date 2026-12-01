import React from "react";
import { router } from "expo-router";
import { SavedPlacesScreen } from "../components/maps/SavedPlacesScreen";
export default function SavedPlaces() {
  return <SavedPlacesScreen onClose={() => router.replace("/map")} />;
}
