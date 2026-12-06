import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LayoutGrid, List, Table2 } from 'lucide-react-native';
import Pagination from '@/components/ui/Pagination';

const C = {
  bg: '#F8F9FC',
  card: '#FFFFFF',
  headerBg: '#FAF7F4',
  border: '#EEF0F6',
  borderLight: '#F3F5F9',
  text: '#111625',
  textSub: '#7B8497',
  textMuted: '#9DA6B9',
  caramel: '#C79F6F',
  caramelBg: '#FBF2E3',
  caramelText: '#8C6734',
  caramelBorder: '#EAD5B8',
  emerald: '#059669',
};

const VIEW_MODES = [
  { key: 'tile', label: 'Tile', Icon: LayoutGrid },
  { key: 'list', label: 'List', Icon: List },
  { key: 'table', label: 'Table', Icon: Table2 },
];

export default function DataView({
  data = [],
  keyExtractor,
  viewMode: controlledViewMode,
  onViewModeChange,
  defaultViewMode = 'list',
  renderListItem,
  renderTileItem,
  tableColumns = [],
  loading = false,
  loadingText = 'Loading…',
  refreshing = false,
  onRefresh,
  ListEmptyComponent,
  countLabel,
  statusLabel,
  bottomPadding = 28,
  onRowPress,
  pageSize = 5,
  enablePagination = true,
}) {
  const [internalMode, setInternalMode] = useState(defaultViewMode);
  const mode = controlledViewMode ?? internalMode;
  const [currentPage, setCurrentPage] = useState(1);
  const listRef = useRef(null);
  const tableScrollRef = useRef(null);

  const totalPages = enablePagination
    ? Math.max(1, Math.ceil(data.length / pageSize))
    : 1;

  useEffect(() => {
    setCurrentPage((prev) => Math.min(Math.max(1, prev), totalPages));
  }, [totalPages]);

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedData = useMemo(() => {
    if (!enablePagination) return data;
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, enablePagination, safePage, pageSize]);

  const handlePageChange = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setCurrentPage(clamped);
    listRef.current?.scrollToOffset?.({ offset: 0, animated: true });
    tableScrollRef.current?.scrollTo?.({ y: 0, animated: true });
  };

  const handleSelectMode = (nextMode) => {
    if (onViewModeChange) {
      onViewModeChange(nextMode);
    } else {
      setInternalMode(nextMode);
    }
  };

  const refreshCtrl = onRefresh ? (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[C.caramel]}
      tintColor={C.caramel}
    />
  ) : undefined;

  return (
    <View style={s.root}>
      {/* Toolbar: Count + View Switcher */}
      <View style={s.toolbarContainer}>
        <View style={s.toolbar}>
          <View style={s.metaLeft}>
            {countLabel ? <Text style={s.metaCount}>{countLabel}</Text> : null}
            {statusLabel ? (
              <View style={s.statusTag}>
                <View style={s.statusDot} />
                <Text style={s.statusText}>{statusLabel}</Text>
              </View>
            ) : null}
          </View>

          <View style={s.switcher}>
            {VIEW_MODES.map(({ key, label, Icon }) => {
              const active = mode === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[s.switchBtn, active && s.switchBtnActive]}
                  onPress={() => handleSelectMode(key)}
                  activeOpacity={0.75}
                  accessibilityLabel={`${label} view`}
                >
                  <Icon
                    size={13}
                    color={active ? C.caramelText : C.textSub}
                    strokeWidth={active ? 2.2 : 1.8}
                  />
                  <Text style={[s.switchText, active && s.switchTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      {/* Content */}
      {loading ? (
        <View style={s.loaderWrap}>
          <ActivityIndicator size="large" color={C.caramel} />
          <Text style={s.loaderText}>{loadingText}</Text>
        </View>
      ) : mode === 'table' ? (
        <ScrollView
          ref={tableScrollRef}
          contentContainerStyle={[s.tableScrollContent, { paddingBottom: bottomPadding }]}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshCtrl}
        >
          {data.length === 0 ? (
            ListEmptyComponent || null
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={s.tableHorizontalContent}
              >
                <View style={s.tableCard}>
                  {/* Header Row */}
                  <View style={s.tableHeaderRow}>
                    {tableColumns.map((col) => (
                      <View
                        key={col.key}
                        style={[
                          s.tableCell,
                          { width: col.width || 130 },
                          col.align === 'right' && { alignItems: 'flex-end' },
                          col.align === 'center' && { alignItems: 'center' },
                        ]}
                      >
                        <Text style={s.tableHeaderText} numberOfLines={1}>
                          {col.title}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Data Rows */}
                  {paginatedData.map((item, index) => {
                    const RowContainer = onRowPress ? TouchableOpacity : View;
                    return (
                      <RowContainer
                        key={keyExtractor ? keyExtractor(item, index) : String(index)}
                        onPress={onRowPress ? () => onRowPress(item) : undefined}
                        activeOpacity={onRowPress ? 0.75 : undefined}
                        style={[
                          s.tableRow,
                          index % 2 === 1 && s.tableRowAlt,
                          index === paginatedData.length - 1 && { borderBottomWidth: 0 },
                        ]}
                      >
                        {tableColumns.map((col) => (
                          <View
                            key={col.key}
                            style={[
                              s.tableCell,
                              { width: col.width || 130 },
                              col.align === 'right' && { alignItems: 'flex-end' },
                              col.align === 'center' && { alignItems: 'center' },
                            ]}
                          >
                            {col.render(item, index)}
                          </View>
                        ))}
                      </RowContainer>
                    );
                  })}
                </View>
              </ScrollView>
              {enablePagination && (
                <View style={{ paddingHorizontal: 18 }}>
                  <Pagination
                    currentPage={safePage}
                    totalItems={data.length}
                    pageSize={pageSize}
                    onPageChange={handlePageChange}
                  />
                </View>
              )}
            </>
          )}
        </ScrollView>
      ) : (
        <FlatList
          ref={listRef}
          key={mode}
          data={paginatedData}
          numColumns={mode === 'tile' ? 2 : 1}
          keyExtractor={keyExtractor}
          renderItem={({ item, index }) =>
            mode === 'tile' ? (
              <View style={s.tileWrapper}>
                {renderTileItem ? renderTileItem(item, index) : renderListItem(item, index)}
              </View>
            ) : (
              renderListItem(item, index)
            )
          }
          columnWrapperStyle={mode === 'tile' ? s.tileRow : undefined}
          contentContainerStyle={[
            s.listContent,
            { paddingBottom: bottomPadding },
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={ListEmptyComponent}
          ListFooterComponent={
            enablePagination && data.length > 0 ? (
              <Pagination
                currentPage={safePage}
                totalItems={data.length}
                pageSize={pageSize}
                onPageChange={handlePageChange}
              />
            ) : null
          }
          refreshControl={refreshCtrl}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
  },
  toolbarContainer: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaLeft: {
    flex: 1,
    gap: 2,
  },
  metaCount: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
  },
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.emerald,
  },
  statusText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11,
    color: C.textMuted,
  },
  switcher: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 3,
    gap: 2,
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
  },
  switchBtnActive: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  switchText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11.5,
    color: C.textSub,
  },
  switchTextActive: {
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },

  loaderWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loaderText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13.5,
    color: C.textSub,
  },

  listContent: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 4,
    gap: 12,
  },
  tileRow: {
    justifyContent: 'space-between',
    gap: 12,
  },
  tileWrapper: {
    flex: 1,
    maxWidth: '48.5%',
  },

  // Table Styles
  tableScrollContent: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 4,
  },
  tableHorizontalContent: {
    flexGrow: 1,
  },
  tableCard: {
    minWidth: '100%',
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  tableHeaderText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  tableRowAlt: {
    backgroundColor: '#FCFDFE',
  },
  tableCell: {
    paddingHorizontal: 6,
    justifyContent: 'center',
  },
});
