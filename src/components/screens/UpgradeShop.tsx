import { styled } from "@linaria/react";
import { ArrowRight } from "lucide-react";
import { icons } from "@/assets/assetPaths";
import {
  PERMANENT_UPGRADE_LIST,
  type PermanentUpgrade,
} from "@/data/config/permanentUpgrades";
import { UI_STRINGS } from "@/data/config/ui";
import { useProgressStore } from "@/store/progressStore";
import {
  getUpgradePrice,
  getUpgradeRank,
} from "@/utils/player/permanentUpgrades";
import { Button } from "../ui/Button";
import { CoinCounter } from "../ui/CoinCounter";
import { IconSlot } from "../ui/IconSlot";
import { Pips } from "../ui/Pips";
import { Screen } from "../ui/Screen";

interface UpgradeShopProps {
  onBack: () => void;
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: calc(var(--px) * 5);
  width: min(1000px, 100%);
  padding: var(--px);
  box-sizing: border-box;
`;

const Card = styled.div`
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 3);
  padding: calc(var(--px) * 3);
  background: var(--c-panel);
  box-shadow: var(--frame-raised);

  &[data-maxed="true"] {
    background: #3a3320;
  }
`;

const Text = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 1.5);
`;

const Name = styled.span`
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const Description = styled.span`
  color: var(--c-muted);
  font-size: var(--fs-xs);
`;

const PriceCoin = styled.img`
  width: 0.9em;
  height: 0.9em;
`;

interface UpgradeCardProps {
  upgrade: PermanentUpgrade;
  rank: number;
  coins: number;
  onBuy: () => void;
}

const UpgradeCard = ({ upgrade, rank, coins, onBuy }: UpgradeCardProps) => {
  const price = getUpgradePrice(upgrade, rank);
  const isMaxed = price === null;

  return (
    <Card data-maxed={isMaxed}>
      <IconSlot src={upgrade.iconUrl} size={64} />
      <Text>
        <Name>{upgrade.name_he}</Name>
        <Description>{upgrade.description_he}</Description>
        <Pips
          filled={rank}
          total={upgrade.maxRank}
          label={`${UI_STRINGS.common.level} ${rank}/${upgrade.maxRank}`}
        />
      </Text>
      <Button
        size="sm"
        tone="primary"
        disabled={isMaxed || price > coins}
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
            {price}
            <PriceCoin src={icons.coin} alt="" aria-hidden />
          </>
        )}
      </Button>
    </Card>
  );
};

export const UpgradeShop = ({ onBack }: UpgradeShopProps) => {
  const coins = useProgressStore((state) => state.coins);
  const upgradeRanks = useProgressStore((state) => state.upgradeRanks);
  const coinsSpent = useProgressStore((state) => state.upgradeCoinsSpent);
  const buyUpgrade = useProgressStore((state) => state.buyUpgrade);
  const refundUpgrades = useProgressStore((state) => state.refundUpgrades);

  return (
    <Screen
      title={UI_STRINGS.shop.title}
      subtitle={UI_STRINGS.shop.subtitle}
      corner={<CoinCounter amount={coins} />}
      footer={
        <>
          <Button onClick={onBack}>
            <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
          </Button>
          <Button
            tone="danger"
            onClick={refundUpgrades}
            disabled={coinsSpent === 0}
          >
            {UI_STRINGS.shop.refund} ({coinsSpent})
          </Button>
        </>
      }
    >
      <Grid>
        {PERMANENT_UPGRADE_LIST.map((upgrade) => (
          <UpgradeCard
            key={upgrade.id}
            upgrade={upgrade}
            rank={getUpgradeRank(upgrade, upgradeRanks)}
            coins={coins}
            onBuy={() => buyUpgrade(upgrade.id)}
          />
        ))}
      </Grid>
    </Screen>
  );
};
