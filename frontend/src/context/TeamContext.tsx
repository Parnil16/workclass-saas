import { createContext, useContext, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import { clearCurrentTeamId, getCurrentTeamId, setCurrentTeamId as persistCurrentTeamId } from "../services/storage";

type TeamContextValue = {
  currentTeamId: string | null;
  setCurrentTeamId: (teamId: string | null) => void;
};

const TeamContext = createContext<TeamContextValue | undefined>(undefined);

export function TeamProvider({ children }: PropsWithChildren) {
  const [currentTeamId, setCurrentTeamIdState] = useState<string | null>(() => getCurrentTeamId());

  const setCurrentTeamId = (teamId: string | null) => {
    setCurrentTeamIdState(teamId);
    if (!teamId) {
      clearCurrentTeamId();
      return;
    }
    persistCurrentTeamId(teamId);
  };

  const value = useMemo<TeamContextValue>(
    () => ({
      currentTeamId,
      setCurrentTeamId,
    }),
    [currentTeamId]
  );

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const value = useContext(TeamContext);
  if (!value) {
    throw new Error("useTeam must be used within TeamProvider");
  }
  return value;
}
