import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Building2,
  FolderKanban,
  User,
  Phone,
  Mail,
  Repeat,
  Calendar,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { router } from 'expo-router';
import { C, formatDisplayDate } from '@/constants/appTheme';
import ClientAvatar from './ClientAvatar';

export default function ClientDetailModal({ client, onClose, onEdit, onDelete }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={Boolean(client)}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} onPress={onClose} activeOpacity={1} />

        {client ? (
          <Animated.View entering={SlideInDown.duration(280)} style={s.sheet}>
            <View style={s.dragHandle} />

            <View style={s.header}>
              <ClientAvatar
                name={client.clientName}
                index={0}
                size={56}
                radius={16}
                fontSize={20}
              />
              <View style={{ flex: 1, paddingHorizontal: 12 }}>
                <Text style={s.orgTitle} numberOfLines={2}>
                  {client.clientName}
                </Text>
                <View style={s.subRow}>
                  <View
                    style={[
                      s.statusBadge,
                      {
                        backgroundColor:
                          client.isActive !== false ? C.emeraldBg : C.borderLight,
                        borderColor:
                          client.isActive !== false ? C.emeraldBorder : C.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.statusBadgeText,
                        { color: client.isActive !== false ? C.emerald : C.textSub },
                      ]}
                    >
                      {client.isActive !== false ? 'Active' : 'Paused'}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={s.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={16} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <View style={s.serviceBanner}>
                <FolderKanban size={15} color={C.coralText} style={{ marginRight: 8, marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={s.serviceLabel}>Linked Projects</Text>
                  <Text style={s.serviceValue}>
                    {`${Number(client.projectsCount) || 0} ${(Number(client.projectsCount) || 0) === 1 ? 'Project' : 'Projects'}`}
                  </Text>
                  {Array.isArray(client.projects) && client.projects.length > 0 && (
                    <View style={{ marginTop: 8, gap: 6 }}>
                      {client.projects.map((proj) => (
                        <TouchableOpacity
                          key={proj._id}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: '#FFFFFF',
                            borderRadius: 8,
                            paddingHorizontal: 10,
                            paddingVertical: 7,
                            borderWidth: 1,
                            borderColor: 'rgba(194, 65, 36, 0.16)',
                          }}
                          onPress={() => {
                            onClose();
                            router.push({
                              pathname: '/projects/project-detail',
                              params: { id: proj._id },
                            });
                          }}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={{
                              fontFamily: 'Outfit-SemiBold',
                              fontSize: 12.5,
                              color: C.text,
                              flex: 1,
                              marginRight: 8,
                            }}
                            numberOfLines={1}
                          >
                            {proj.projectTitle}
                            {proj.organizationName ? ` (${proj.organizationName})` : ''}
                          </Text>
                          <Text
                            style={{
                              fontFamily: 'Outfit-Medium',
                              fontSize: 11,
                              color: C.coralText,
                            }}
                          >
                            {proj.status || 'In process'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>

              <View style={s.sectionCard}>
                <DetailRow icon={<User size={15} color={C.caramelText} />} label="Contact Person" value={client.clientName} />
                <DetailRow icon={<Phone size={15} color={C.caramelText} />} label="Phone Number" value={client.clientPhone} />
                <DetailRow icon={<Mail size={15} color={C.caramelText} />} label="Email Address" value={client.clientEmail || 'Not provided'} />
                <DetailRow
                  icon={<Repeat size={15} color={C.caramelText} />}
                  label="Billing Model"
                  value={
                    client.isRecurringService
                      ? `Recurring • ${
                          client.recurring_frequency === 'Quaterly'
                            ? 'Quarterly'
                            : client.recurring_frequency || 'Scheduled'
                        }`
                      : 'One-Time Project'
                  }
                />
                <DetailRow
                  icon={<Calendar size={15} color={C.caramelText} />}
                  label="Onboarding Date"
                  value={formatDisplayDate(client.onboardingDate)}
                  isLast
                />
              </View>

              {client.createdAt ? (
                <View style={s.timestampRow}>
                  <Clock size={12} color={C.textMuted} style={{ marginRight: 5 }} />
                  <Text style={s.timestampText}>
                    Added on {formatDisplayDate(client.createdAt)}
                  </Text>
                </View>
              ) : null}

              <View style={s.footerActions}>
                <TouchableOpacity
                  style={s.editActionBtn}
                  onPress={() => {
                    onClose();
                    onEdit(client);
                  }}
                  activeOpacity={0.85}
                >
                  <Pencil size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={s.editActionText}>Edit Client</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={s.deleteActionBtn}
                  onPress={() => {
                    onClose();
                    onDelete(client);
                  }}
                  activeOpacity={0.85}
                >
                  <Trash2 size={15} color={C.danger} style={{ marginRight: 6 }} />
                  <Text style={s.deleteActionText}>Delete</Text>
                </TouchableOpacity>
              </View>

              <View style={{ height: insets.bottom + 22 }} />
            </ScrollView>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

function DetailRow({ icon, label, value, isLast }) {
  return (
    <View style={[s.infoRow, isLast && { borderBottomWidth: 0, paddingBottom: 0 }]}>
      {icon}
      <View style={s.infoBody}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={s.infoVal}>{value}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17, 22, 37, 0.45)' },
  sheet: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: C.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    paddingHorizontal: 22,
    maxHeight: '90%',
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
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
    marginBottom: 16,
  },
  orgTitle: { fontFamily: 'Outfit-Bold', fontSize: 19, color: C.text },
  subRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.slateBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeText: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.slateText },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  statusBadgeText: { fontFamily: 'Outfit-SemiBold', fontSize: 10.5 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.coralBg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
  },
  serviceLabel: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.coralText, opacity: 0.85 },
  serviceValue: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.coralText },
  sectionCard: {
    backgroundColor: C.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 11,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  infoBody: { flex: 1 },
  infoLabel: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub },
  infoVal: { fontFamily: 'Outfit-SemiBold', fontSize: 13.5, color: C.text, marginTop: 1 },
  timestampRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  timestampText: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted },
  footerActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.caramel,
    paddingVertical: 13,
    borderRadius: 13,
  },
  editActionText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: '#FFFFFF' },
  deleteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 13,
  },
  deleteActionText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.danger },
});
