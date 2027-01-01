import { useRef } from "react";
import { styled } from "@linaria/react";
import { ArrowRight } from "lucide-react";

import { icons } from "@/assets/assetPaths";
import {
  PERMANENT_UPGRADE_LIST,
  type PermanentUpgrade,
} from "@/data/config/permanentUpgrades";
import { UI_STRINGS } from "@/data/config/ui";
import { useMenuNavigation } from "@/hooks/controls/useMenuNavigation";
import { useProgressStore } from "@/store/progressStore";
import {
  getUpgradePrice,
  getUpgradeRank,
} from "@/utils/player/permanentUpgrades";
import { AppButton } from "../ui/AppButton";

interface UpgradeShopProps {
  onBack: () => void;
}

const ShopContainer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  background: rgba(0, 0, 0, 0.95);
  color: white;
  font-family: sans-serif;
  direction: rtl;
  z-index: 100;
  padding: 20px;
  box-sizing: border-box;
  overflow-y: auto;
  overflow-x: hidden;
  pointer-events: auto;

  @media (max-width: 768px) {
    padding: 16px;
  }

  @media (max-width: 480px) {
    padding: 12px;
  }
`;

const CoinDisplay = styled.div`
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 24px;
  color: #ffd700;

  @media (max-width: 480px) {
    top: 10px;
    right: 10px;
    font-size: 20px;
    gap: 6px;
  }
`;

const CoinIcon = styled.img`
  width: 32px;
  height: 32px;

  @media (max-width: 480px) {
    width: 24px;
    height: 24px;
  }
`;

const ShopTitle = styled.h1`
  font-size: 36px;
  margin: 20px 0 8px;
  text-align: center;
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.5);
  letter-spacing: 2px;

  @media (max-width: 768px) {
    font-size: 28px;
    margin-top: 36px;
  }

  @media (max-width: 480px) {
    font-size: 24px;
  }
`;

const ShopSubtitle = styled.p`
  margin: 0 0 20px;
  font-size: 16px;
  color: #aaa;
  text-align: center;

  @media (max-width: 480px) {
    font-size: 14px;
    margin-bottom: 12px;
  }
`;

const UpgradeGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  max-width: 1000px;
  width: 100%;
  padding: 20px;
  margin-bottom: 24px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 16px;
  border: 2px solid rgba(255, 255, 255, 0.1);
  box-sizing: border-box;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
    gap: 12px;
    padding: 12px;
  }
`;

const UpgradeCard = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: linear-gradient(145deg, #2a2a2a, #1f1f1f);
  border: 3px solid #444;
  border-radius: 12px;

  &[data-maxed="true"] {
    border-color: #ffd700;
  }

  /* The shared button is sized for menus; keep the buy button small here. */
  button {
    flex-shrink: 0;
    padding: 8px 10px;
    font-size: 16px;
    gap: 6px;
    white-space: nowrap;
  }
`;

const UpgradeIcon = styled.img`
  width: 56px;
  height: 56px;
  object-fit: contain;
  flex-shrink: 0;
  image-rendering: pixelated;
`;

const UpgradeInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 0;
`;

const UpgradeName = styled.h3`
  margin: 0;
  font-size: 18px;
`;

const UpgradeDescription = styled.p`
  margin: 0;
  font-size: 14px;
  color: #bbb;
`;

const Pips = styled.div`
  display: flex;
  gap: 4px;
`;

const Pip = styled.span`
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 1px solid #888;
  background: #111;
  box-sizing: border-box;

  &[data-filled="true"] {
    background: #ffd700;
    border-color: #ffd700;
  }
`;

const PriceCoin = styled.img`
  width: 20px;
  height: 20px;
`;

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: center;
  padding-bottom: 20px;
`;

interface UpgradeRowProps {
  upgrade: PermanentUpgrade;
  rank: number;
  coins: number;
  onBuy: () => void;
}

const UpgradeRow = ({ upgrade, rank, coins, onBuy }: UpgradeRowProps) => {
  const price = getUpgradePrice(upgrade, rank);
  const isMaxed = price === null;
  const canBuy = !isMaxed && price <= coins;

  return (
    <UpgradeCard data-maxed={isMaxed}>
      <UpgradeIcon src={upgrade.iconUrl} alt="" aria-hidden />
      <UpgradeInfo>
        <UpgradeName>{upgrade.name_he}</UpgradeName>
        <UpgradeDescription>{upgrade.description_he}</UpgradeDescription>
        <Pips
          role="img"
          aria-label={`${UI_STRINGS.common.level} ${rank}/${upgrade.maxRank}`}
        >
          {Array.from({ length: upgrade.maxRank }, (_, index) => (
            <Pip key={index} data-filled={index < rank} />
          ))}
        </Pips>
      </UpgradeInfo>
      <AppButton
        variant="compact"
        disabled={!canBuy}
        onClick={onBuy}
        aria-label={
          isMaxed
            ? `${upgrade.name_he}: ${UI_STRINGS.shop.maxed}`
            : `${UI_STRINGS.common.buy} ${upgrade.name_he}: ${price}`
        }
      >
        {isMaxed ? (
          UI_STRINGS.shop.maxed
        ) : (
          <>
            {UI_STRINGS.common.buy} {price}
            <PriceCoin src={icons.coin} alt="" aria-hidden />
          </>
        )}
      </AppButton>
    </UpgradeCard>
  );
};

export const UpgradeShop = ({ onBack }: UpgradeShopProps) => {
  const coins = useProgressStore((state) => state.coins);
  const upgradeRanks = useProgressStore((state) => state.upgradeRanks);
  const coinsSpent = useProgressStore((state) => state.upgradeCoinsSpent);
  const buyUpgrade = useProgressStore((state) => state.buyUpgrade);
  const refundUpgrades = useProgressStore((state) => state.refundUpgrades);
  const containerRef = useRef<HTMLDivElement>(null);

  useMenuNavigation({ containerRef, isActive: true });

  return (
    <ShopContainer ref={containerRef} data-menu-container="true">
      <CoinDisplay>
        <CoinIcon src={icons.coin} alt={UI_STRINGS.common.gold} />
        <span>{coins}</span>
      </CoinDisplay>

      <ShopTitle>{UI_STRINGS.shop.title}</ShopTitle>
      <ShopSubtitle>{UI_STRINGS.shop.subtitle}</ShopSubtitle>

      <UpgradeGrid>
        {PERMANENT_UPGRADE_LIST.map((upgrade) => (
          <UpgradeRow
            key={upgrade.id}
            upgrade={upgrade}
            rank={getUpgradeRank(upgrade, upgradeRanks)}
            coins={coins}
            onBuy={() => buyUpgrade(upgrade.id)}
          />
        ))}
      </UpgradeGrid>

      <Footer>
        <AppButton onClick={onBack} variant="compact">
          <ArrowRight /> {UI_STRINGS.common.back}
        </AppButton>
        <AppButton
          onClick={refundUpgrades}
          variant="compact"
          disabled={coinsSpent === 0}
        >
          {UI_STRINGS.shop.refund} ({coinsSpent})
        </AppButton>
      </Footer>
    </ShopContainer>
  );
};
