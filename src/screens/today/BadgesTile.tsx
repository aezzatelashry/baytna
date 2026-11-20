import { useState } from 'react';
import { View } from 'react-native';

import { Button, Row, Tile, Txt } from '@/components/kit';
import { Radius, RowDir, Spacing, themed } from '@/constants/theme';
import { badgeFacts } from '@/domain/badge-facts';
import { BADGE_TIER_LABELS, evaluateBadges, type Badge } from '@/domain/badges';
import { weekDays } from '@/domain/week';
import { currentWeekStart, useStore } from '@/store/store';

const BAR_HEIGHT = 8;
const CLOSEST_SHOWN = 3;

/** The family's badges and level, worked out from this week's list, plan and offers. */
export function BadgesTile() {
  const weekStartsOn = useStore((state) => state.weekStartsOn);
  const items = useStore((state) => state.items);
  const plan = useStore((state) => state.plan);
  const offers = useStore((state) => state.offers);
  const customMeals = useStore((state) => state.customMeals);
  const staples = useStore((state) => state.staples);
  const fresh = useStore((state) => state.fresh);
  const household = useStore((state) => state.household);
  const budget = useStore((state) => state.budget);
  const [isOpen, setIsOpen] = useState(false);

  const weekStart = currentWeekStart(weekStartsOn);
  const standing = evaluateBadges(
    badgeFacts({
      items: items.filter((item) => item.weekStart === weekStart),
      plan,
      weekDays: weekDays(weekStart),
      offers,
      customMeals,
      stockItems: staples.length + fresh.length,
      isLinked: household !== null,
      budget,
    }),
  );

  // Collapsed, the ones closest to being earned come first: that is what to do next.
  const closest = standing.badges
    .filter((badge) => !badge.isEarned)
    .sort((a, b) => b.fraction - a.fraction)
    .slice(0, CLOSEST_SHOWN);
  const shown = isOpen ? standing.badges : closest;
  const nextAt = standing.nextLevelAt;

  return (
    <Tile>
      <Txt kind="title">شارات العيلة</Txt>
      <Txt kind="strong">
        مستوى العيلة: {standing.level.name}. الشارات اللي اتجمعت: {standing.earnedCount} من {standing.badges.length}.
      </Txt>
      {nextAt !== null && (
        <>
          <Bar fraction={(standing.xp - standing.level.from) / (nextAt - standing.level.from)} />
          <Txt kind="label">
            {standing.xp} نقطة، والمستوى الجاي عند {nextAt}.
          </Txt>
        </>
      )}
      {shown.length === 0 && <Txt>كل الشارات اتجمعت الأسبوع ده.</Txt>}
      {shown.map((badge) => (
        <BadgeRow key={badge.id} badge={badge} />
      ))}
      <Button kind="secondary" label={isOpen ? 'اخفي الباقي' : 'كل الشارات'} onPress={() => setIsOpen(!isOpen)} />
    </Tile>
  );
}

function BadgeRow({ badge }: { badge: Badge }) {
  const styles = useStyles();
  return (
    <View style={styles.badge}>
      <Row>
        <Txt kind="strong" style={styles.grow}>
          {badge.title}
        </Txt>
        <Txt kind="label">{badge.isEarned ? 'اتجمعت' : `${BADGE_TIER_LABELS[badge.tier]} ${badge.xp} نقطة`}</Txt>
      </Row>
      <Bar fraction={badge.fraction} />
      {!badge.isEarned && <Txt kind="label">{badge.how}</Txt>}
    </View>
  );
}

function Bar({ fraction }: { fraction: number }) {
  const styles = useStyles();
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${percent}%` }]} />
    </View>
  );
}

const useStyles = themed((c) => ({
  grow: { flex: 1 },
  badge: { gap: Spacing.one, paddingVertical: Spacing.one },
  track: { height: BAR_HEIGHT, borderRadius: Radius.pill, backgroundColor: c.track, flexDirection: RowDir },
  fill: { height: BAR_HEIGHT, borderRadius: Radius.pill, backgroundColor: c.brand },
}));
