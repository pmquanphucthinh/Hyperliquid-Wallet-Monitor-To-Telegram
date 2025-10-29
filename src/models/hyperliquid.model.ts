export interface Position {
  coin: string;
  szi: string;
  entryPx: string | null;
  unrealizedPnl: string;
  leverage: {
    type: string;
    value: number;
  };
  marginUsed: string;
  liquidationPx: string | null;
}

export interface AssetPosition {
  position: Position;
  type: string;
}

export interface ClearinghouseState {
  assetPositions: AssetPosition[];
  marginSummary: {
    accountValue: string;
    totalMarginUsed: string;
    totalNtlPos: string;
    totalRawUsd: string;
  };
  crossMaintenanceMarginUsed: string;
  crossMarginSummary: {
    accountValue: string;
    totalMarginUsed: string;
    totalNtlPos: string;
    totalRawUsd: string;
  };
  withdrawablable: string;
}
