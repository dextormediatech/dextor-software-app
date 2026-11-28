import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Linking,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  FileSpreadsheet,
  Building2,
  Briefcase,
  Download,
  ExternalLink,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

function getOneTimeTotal(quotation) {
  const items = Array.isArray(quotation?.items) ? quotation.items : [];
  if (items.length === 0) return Number(quotation?.totalAmount) || 0;
  return items
    .filter((it) => (it.billing || 'One-Time').trim().toLowerCase() === 'one-time')
    .reduce((sum, it) => {
      const n = Number(it.amount);
      return sum + (!Number.isNaN(n) ? n : 0);
    }, 0);
}

export default function QuotationDetailModal({
  quotation,
  onClose,
  onSharePdf,
  onEdit,
  onDelete,
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 680;

  return (
    <Modal
      visible={Boolean(quotation)}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} onPress={onClose} activeOpacity={1} />

        {quotation ? (
          <Animated.View
            entering={SlideInDown.duration(280)}
            style={[
              s.sheet,
              {
                maxWidth: isWide ? 580 : '100%',
                maxHeight: height * 0.88,
              },
            ]}
          >
            <View style={s.dragHandle} />

            <View style={s.header}>
              <View style={s.iconBadge}>
                <FileSpreadsheet size={22} color={C.caramelText} />
              </View>
              <View style={{ flex: 1, paddingHorizontal: 12 }}>
                <Text style={s.qNum}>{quotation.quotationNumber}</Text>
                <Text style={s.title} numberOfLines={2}>
                  {quotation.title}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={s.closeBtn}>
                <X size={16} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
            >
              {/* Client & Service */}
              <View style={s.infoCard}>
                <View style={s.infoRow}>
                  <Building2 size={14} color={C.caramelText} />
                  <Text style={s.infoText}>
                    {quotation.clientDetails?.organizationName} ·{' '}
                    {quotation.clientDetails?.clientName} ({quotation.clientDetails?.clientPhone})
                  </Text>
                </View>
                <View style={s.infoRow}>
                  <Briefcase size={14} color={C.coralText} />
                  <Text style={[s.infoText, { color: C.coralText, fontFamily: 'Outfit-SemiBold' }]}>
                    {quotation.serviceName}
                  </Text>
                </View>
              </View>

              {/* Deliverables */}
              <Text style={s.sectionTitle}>Quotation Items</Text>
              <View style={s.itemsCard}>
                {(quotation.items || []).map((item, idx) => (
                  <View
                    key={idx}
                    style={[
                      s.itemRow,
                      idx === quotation.items.length - 1 && { borderBottomWidth: 0 },
                    ]}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={s.itemTitle}>{item.title}</Text>
                      {item.description ? (
                        <Text style={s.itemDesc}>{item.description}</Text>
                      ) : null}
                      <Text style={s.itemBilling}>{item.billing || 'One-Time'}</Text>
                    </View>
                    <Text style={s.itemAmount}>{formatAmount(item.amount) || '₹ 0'}</Text>
                  </View>
                ))}
                <View style={s.totalBar}>
                  <Text style={s.totalLabel}>Total Value (One-Time)</Text>
                  <Text style={s.totalVal}>
                    {formatAmount(getOneTimeTotal(quotation)) || '₹ 0'}
                  </Text>
                </View>
              </View>

              {/* Notes & Terms */}
              {quotation.notes ? (
                <View style={s.textBlock}>
                  <Text style={s.blockLabel}>Notes</Text>
                  <Text style={s.blockBody}>{quotation.notes}</Text>
                </View>
              ) : null}

              {quotation.terms ? (
                <View style={s.textBlock}>
                  <Text style={s.blockLabel}>Terms & Conditions</Text>
                  <Text style={s.blockBody}>{quotation.terms}</Text>
                </View>
              ) : null}

              {/* Signatures Summary */}
              <View style={s.textBlock}>
                <Text style={s.blockLabel}>Signatories</Text>
                <Text style={s.blockBody}>
                  • Authorized Person: {quotation.signatures?.authorizedPerson?.name || '—'}
                  {'\n'}• Co-Ordinator: {quotation.signatures?.coordinator?.name || '—'}
                  {'\n'}• Client Approver: Blank (awaiting client approval)
                </Text>
              </View>

              <Text style={s.dateNote}>
                Created on {formatDisplayDate(quotation.createdAt)}
              </Text>

              {/* Actions */}
              <View style={s.footerActions}>
                <TouchableOpacity
                  style={s.primaryBtn}
                  onPress={() => onSharePdf(quotation)}
                  activeOpacity={0.85}
                >
                  <Download size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={s.primaryBtnText}>Share PDF</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={s.cloudBtn}
                  onPress={() => {
                    const target = quotation;
                    onClose();
                    onEdit(target);
                  }}
                  activeOpacity={0.85}
                >
                  <Pencil size={15} color={C.caramelText} />
                </TouchableOpacity>

                {quotation.pdfUrl ? (
                  <TouchableOpacity
                    style={s.cloudBtn}
                    onPress={() => Linking.openURL(quotation.pdfUrl)}
                    activeOpacity={0.85}
                  >
                    <ExternalLink size={15} color={C.caramelText} />
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={s.deleteBtn}
                  onPress={() => {
                    onClose();
                    onDelete(quotation);
                  }}
                  activeOpacity={0.85}
                >
                  <Trash2 size={15} color={C.danger} />
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17, 22, 37, 0.45)' },
  sheet: {
    width: '100%',
    backgroundColor: C.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    paddingHorizontal: 20,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
    marginBottom: 14,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qNum: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText },
  title: { fontFamily: 'Outfit-Bold', fontSize: 17.5, color: C.text, marginTop: 1 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    backgroundColor: C.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 8,
    marginBottom: 14,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoText: { fontFamily: 'Outfit-Medium', fontSize: 13, color: C.text, flex: 1 },
  sectionTitle: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text, marginBottom: 8 },
  itemsCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    marginBottom: 14,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
  },
  itemTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 13.5, color: C.text },
  itemDesc: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, marginTop: 2 },
  itemBilling: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.caramelText, marginTop: 3 },
  itemAmount: { fontFamily: 'Outfit-Bold', fontSize: 13.5, color: C.text },
  totalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.text,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  totalLabel: { fontFamily: 'Outfit-SemiBold', fontSize: 13, color: '#FFFFFF' },
  totalVal: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.caramelBg },
  textBlock: {
    backgroundColor: C.inputBg,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginBottom: 12,
  },
  blockLabel: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText, marginBottom: 4 },
  blockBody: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub, lineHeight: 19 },
  dateNote: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted, textAlign: 'center', marginTop: 4 },
  footerActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.caramel,
    paddingVertical: 13,
    borderRadius: 13,
  },
  primaryBtnText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: '#FFFFFF' },
  cloudBtn: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    borderRadius: 13,
  },
  deleteBtn: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    borderRadius: 13,
  },
});
