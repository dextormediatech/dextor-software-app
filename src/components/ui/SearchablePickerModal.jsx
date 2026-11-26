import React, { useState, useMemo } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Search, X, ChevronDown, Check } from "lucide-react-native";
import { C } from "@/constants/appTheme";

/**
 * Reusable searchable dropdown trigger + modal.
 * Supports searching across multiple fields via `filterFn`.
 */
export default function SearchablePickerModal({
  label,
  placeholder = "Select an item...",
  searchPlaceholder = "Search by client, organization, or title...",
  items = [],
  selectedId = "",
  onSelect,
  getId = (item) => item?._id || "",
  getLabel = (item) => item?.title || "",
  getSubLabel = () => "",
  getBadge = () => "",
  filterFn,
  emptyText = "No matching records found",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedItem = useMemo(
    () => items.find((item) => getId(item) === selectedId) || null,
    [items, selectedId, getId]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    if (filterFn) return items.filter((item) => filterFn(item, q));
    return items.filter((item) => {
      const primary = String(getLabel(item) || "").toLowerCase();
      const sub = String(getSubLabel(item) || "").toLowerCase();
      const badge = String(getBadge(item) || "").toLowerCase();
      return primary.includes(q) || sub.includes(q) || badge.includes(q);
    });
  }, [items, query, filterFn, getLabel, getSubLabel, getBadge]);

  const handleOpen = () => {
    if (disabled) return;
    setQuery("");
    setOpen(true);
  };

  const handlePick = (item) => {
    onSelect?.(item);
    setOpen(false);
  };

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <TouchableOpacity
        style={[styles.trigger, disabled && styles.triggerDisabled]}
        onPress={handleOpen}
        activeOpacity={0.75}
      >
        <View style={styles.triggerTextWrap}>
          {selectedItem ? (
            <>
              <Text style={styles.triggerValue} numberOfLines={1}>
                {getLabel(selectedItem)}
              </Text>
              {getSubLabel(selectedItem) ? (
                <Text style={styles.triggerSub} numberOfLines={1}>
                  {getSubLabel(selectedItem)}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.triggerPlaceholder} numberOfLines={1}>
              {placeholder}
            </Text>
          )}
        </View>
        <ChevronDown size={18} color={C.textSub} />
      </TouchableOpacity>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView style={styles.modalRoot} edges={["top", "bottom"]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{label || "Select"}</Text>
            <TouchableOpacity
              onPress={() => setOpen(false)}
              style={styles.closeBtn}
              hitSlop={10}
            >
              <X size={20} color={C.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Search size={17} color={C.textSub} />
            <TextInput
              style={styles.searchInput}
              placeholder={searchPlaceholder}
              placeholderTextColor={C.textMuted}
              value={query}
              onChangeText={setQuery}
              autoFocus
              clearButtonMode="while-editing"
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
                <X size={16} color={C.textSub} />
              </TouchableOpacity>
            ) : null}
          </View>

          <FlatList
            data={filteredItems}
            keyExtractor={(item, idx) => String(getId(item) || idx)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>{emptyText}</Text>
              </View>
            }
            renderItem={({ item }) => {
              const id = getId(item);
              const isSelected = id === selectedId;
              const badge = getBadge(item);
              const sub = getSubLabel(item);
              return (
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardActive]}
                  onPress={() => handlePick(item)}
                  activeOpacity={0.75}
                >
                  <View style={styles.optionLeft}>
                    <View style={styles.optionTopRow}>
                      {badge ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{badge}</Text>
                        </View>
                      ) : null}
                      <Text
                        style={[
                          styles.optionTitle,
                          isSelected && styles.optionTitleActive,
                        ]}
                        numberOfLines={1}
                      >
                        {getLabel(item)}
                      </Text>
                    </View>
                    {sub ? (
                      <Text style={styles.optionSub} numberOfLines={2}>
                        {sub}
                      </Text>
                    ) : null}
                  </View>
                  {isSelected ? <Check size={18} color={C.caramelDark} /> : null}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontFamily: "Outfit-Medium",
    color: C.text,
    marginBottom: 6,
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  triggerDisabled: {
    opacity: 0.6,
  },
  triggerTextWrap: {
    flex: 1,
  },
  triggerValue: {
    fontSize: 14,
    fontFamily: "Outfit-SemiBold",
    color: C.text,
  },
  triggerSub: {
    fontSize: 12,
    fontFamily: "Outfit-Regular",
    color: C.textSub,
    marginTop: 2,
  },
  triggerPlaceholder: {
    fontSize: 14,
    fontFamily: "Outfit-Regular",
    color: C.textMuted,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: C.bg,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalTitle: {
    fontSize: 17,
    fontFamily: "Outfit-Bold",
    color: C.text,
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Outfit-Regular",
    color: C.text,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 10,
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Outfit-Medium",
    color: C.textSub,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  optionCardActive: {
    borderColor: C.caramelDark,
    backgroundColor: C.caramelBg,
  },
  optionLeft: {
    flex: 1,
  },
  optionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  badge: {
    backgroundColor: C.slateBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: "Outfit-Bold",
    color: C.caramelText,
  },
  optionTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Outfit-SemiBold",
    color: C.text,
  },
  optionTitleActive: {
    color: C.caramelText,
  },
  optionSub: {
    fontSize: 12,
    fontFamily: "Outfit-Regular",
    color: C.textSub,
    marginTop: 4,
  },
});
