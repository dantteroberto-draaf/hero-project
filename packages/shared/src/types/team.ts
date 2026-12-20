export interface TeamEmblemConfig {
  shape: string;
  primaryColor: string;
  secondaryColor: string;
  icon: string;
}

export interface Team {
  id: string;
  name: string;
  motto: string;
  emblemConfig: TeamEmblemConfig;
  leaderId: string;
  treasuryPilas: number;
  upgradeXpLevel: number;
  upgradeCapacityLevel: number;
  createdAt: string;
}
