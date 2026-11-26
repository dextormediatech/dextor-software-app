import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/constants/appTheme';

export default function NestedSubTabsBar({
  state,
  descriptors,
  navigation,
  sectionTitle,
  sectionSubtitle,
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.wrapper, { paddingTop: Math.max(insets.top + 14, 28) }]}>
      <View style={s.container}>
        {/* Brand Header */}
        <View style={s.headerRow}>
          <View style={s.brandRow}>
            <Image
              source={require('../../../assets/dextor_logo.jpg')}
              style={s.logoImg}
              resizeMode="cover"
            />
            <View>
              <Text style={s.title}>{sectionTitle}</Text>
              {sectionSubtitle ? (
                <Text style={s.subtitle}>{sectionSubtitle}</Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* Sub-Tabs Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.tabsScroll}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const label =
              options.tabBarLabel !== undefined
                ? options.tabBarLabel
                : options.title !== undefined
                  ? options.title
                  : route.name;

            const isFocused = state.index === index;
            const IconRenderer = options.tabBarIcon;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                onPress={onPress}
                activeOpacity={0.8}
                style={[s.tabPill, isFocused && s.tabPillActive]}
              >
                {IconRenderer
                  ? IconRenderer({
                      focused: isFocused,
                      color: isFocused ? C.caramelText : C.textSub,
                      size: 14,
                    })
                  : null}
                <Text style={[s.tabText, isFocused && s.tabTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    backgroundColor: C.bg,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingBottom: 12,
  },
  container: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoImg: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  title: {
    fontFamily: 'Outfit-Bold',
    fontSize: 20,
    color: C.text,
    lineHeight: 24,
  },
  subtitle: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
  },
  tabsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  tabPillActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramel,
  },
  tabText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.textSub,
  },
  tabTextActive: {
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
});
