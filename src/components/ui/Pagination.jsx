import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

const C = {
  card: '#FFFFFF',
  border: '#EEF0F6',
  text: '#111625',
  textSub: '#7B8497',
  textMuted: '#9DA6B9',
  caramel: '#C79F6F',
  caramelBg: '#FBF2E3',
  caramelText: '#8C6734',
  caramelBorder: '#EAD5B8',
};

function getPageNumbers(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('...');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('...');
  pages.push(totalPages);
  return pages;
}

export default function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 5,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize || totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);
  const pages = getPageNumbers(safePage, totalPages);

  return (
    <View style={s.container}>
      <Text style={s.rangeText}>
        Showing {startItem}–{endItem} of {totalItems}
      </Text>

      <View style={s.controlsRow}>
        <TouchableOpacity
          style={[s.navBtn, safePage <= 1 && s.navBtnDisabled]}
          onPress={() => onPageChange?.(safePage - 1)}
          disabled={safePage <= 1}
          activeOpacity={0.75}
          accessibilityLabel="Previous page"
        >
          <ChevronLeft size={16} color={safePage <= 1 ? C.textMuted : C.text} />
        </TouchableOpacity>

        <View style={s.pagesRow}>
          {pages.map((p, idx) =>
            p === '...' ? (
              <Text key={`ellipsis-${idx}`} style={s.ellipsis}>
                …
              </Text>
            ) : (
              <TouchableOpacity
                key={`page-${p}`}
                style={[s.pageBtn, p === safePage && s.pageBtnActive]}
                onPress={() => onPageChange?.(p)}
                activeOpacity={0.75}
              >
                <Text style={[s.pageText, p === safePage && s.pageTextActive]}>
                  {p}
                </Text>
              </TouchableOpacity>
            )
          )}
        </View>

        <TouchableOpacity
          style={[s.navBtn, safePage >= totalPages && s.navBtnDisabled]}
          onPress={() => onPageChange?.(safePage + 1)}
          disabled={safePage >= totalPages}
          activeOpacity={0.75}
          accessibilityLabel="Next page"
        >
          <ChevronRight
            size={16}
            color={safePage >= totalPages ? C.textMuted : C.text}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    marginTop: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    gap: 10,
  },
  rangeText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
    color: C.textSub,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F8F9FC',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.45,
  },
  pagesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageBtn: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: '#F8F9FC',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnActive: {
    backgroundColor: C.caramelBg,
    borderColor: C.caramelBorder,
  },
  pageText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: C.textSub,
  },
  pageTextActive: {
    color: C.caramelText,
    fontFamily: 'Outfit-Bold',
  },
  ellipsis: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: C.textMuted,
    paddingHorizontal: 4,
  },
});
