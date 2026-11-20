import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon, Tile, Txt, type IconName } from '@/components/kit';
import { MIN_TOUCH, Radius, RowDir, Spacing, themed, usePalette } from '@/constants/theme';

const OPEN_ICON: IconName = { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' };
const CLOSED_ICON: IconName = { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' };
const BADGE_SIZE = 44;

type SummaryRowProps = {
  icon: IconName;
  title: string;
  /** One line that says the state without opening the row. */
  subtitle: string;
  /** A short count shown beside the title, such as "10" or "2/3". */
  count?: string;
  /** What opens under the header. A row with no children does not fold. */
  children?: ReactNode;
};

/** One line of "today": an icon, the state in a sentence, and what is behind it on a tap. */
export function SummaryRow({ icon, title, subtitle, count, children }: SummaryRowProps) {
  const palette = usePalette();
  const styles = useStyles();
  const [isOpen, setIsOpen] = useState(false);
  const isFoldable = children !== undefined && children !== null;

  const header = (
    <View style={styles.header}>
      <View style={styles.badge}>
        <Icon name={icon} color={palette.brand} />
      </View>
      <View style={styles.grow}>
        <View style={styles.titleLine}>
          <Txt kind="strong">{title}</Txt>
          {count !== undefined && (
            <View style={styles.count}>
              <Txt kind="label" style={styles.countText}>
                {count}
              </Txt>
            </View>
          )}
        </View>
        <Txt kind="label">{subtitle}</Txt>
      </View>
      {isFoldable && <Icon name={isOpen ? OPEN_ICON : CLOSED_ICON} color={palette.muted} />}
    </View>
  );

  return (
    <Tile>
      {isFoldable ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${subtitle}`}
          accessibilityState={{ expanded: isOpen }}
          onPress={() => setIsOpen(!isOpen)}
          style={styles.press}>
          {header}
        </Pressable>
      ) : (
        header
      )}
      {isFoldable && isOpen && <View style={styles.body}>{children}</View>}
    </Tile>
  );
}

const useStyles = themed((c) => ({
  press: { minHeight: MIN_TOUCH },
  header: { flexDirection: RowDir, alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1, minWidth: 0 },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: Radius.control,
    backgroundColor: c.paper3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleLine: { flexDirection: RowDir, alignItems: 'center', gap: Spacing.two },
  count: { paddingHorizontal: Spacing.two, borderRadius: Radius.pill, backgroundColor: c.paper3 },
  countText: { color: c.brand },
  body: { gap: Spacing.two, paddingTop: Spacing.two },
}));
