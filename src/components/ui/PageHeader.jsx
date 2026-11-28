import React from 'react';
import { View, Text, Image, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Search, X, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/constants/appTheme';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';

export default function PageHeader({
  navTitle,
  heading,
  subtitle,
  actionLabel,
  actionIcon,
  onActionPress,
  search,
  onSearchChange,
  searchPlaceholder,
  children,
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.headerContainer, { paddingTop: Math.max(insets.top + 14, 28) }]}>
      <View style={s.containerResponsive}>
        {/* Top Navbar */}
        <View style={s.navBar}>
          <View style={s.brandRow}>
            <Image
              source={require('../../../assets/dextor_logo.jpg')}
              style={s.logoImg}
              resizeMode="cover"
            />
            <Text style={s.navTitle}>{navTitle}</Text>
          </View>

          <View style={s.navRight}>
            <DrawerAvatarButton />
          </View>
        </View>

        {/* Heading & Section Action */}
        <View style={s.titleRow}>
          <View style={s.titleLeft}>
            <Text style={s.pageHeading}>{heading}</Text>
            {subtitle ? <Text style={s.pageSub}>{subtitle}</Text> : null}
          </View>

          {(actionLabel || onActionPress) && onActionPress ? (
            <TouchableOpacity style={s.addBtn} onPress={onActionPress} activeOpacity={0.85}>
              <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={s.addBtnText}>New</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Optional slot (e.g. summary stats strip) */}
        {children}

        {/* Search Bar */}
        {onSearchChange ? (
          <View style={s.searchWrap}>
            <Search size={15} color={C.textMuted} style={{ marginRight: 10 }} />
            <TextInput
              style={s.searchInput}
              value={search}
              onChangeText={onSearchChange}
              placeholder={searchPlaceholder || 'Search…'}
              placeholderTextColor={C.textMuted}
              autoCapitalize="none"
            />
            {search?.length > 0 ? (
              <TouchableOpacity onPress={() => onSearchChange('')} style={s.searchClear}>
                <X size={13} color={C.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  headerContainer: {
    backgroundColor: C.bg,
  },
  containerResponsive: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 18,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoImg: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  navTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 19,
    color: C.text,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.caramel,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    shadowColor: C.caramel,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  addBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  titleLeft: {
    flex: 1,
  },
  pageHeading: {
    fontFamily: 'Outfit-Bold',
    fontSize: 24,
    color: C.text,
    letterSpacing: -0.3,
  },
  pageSub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    marginTop: 2,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 5,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Outfit-Regular',
    fontSize: 14,
    color: C.text,
  },
  searchClear: {
    padding: 4,
  },
});
