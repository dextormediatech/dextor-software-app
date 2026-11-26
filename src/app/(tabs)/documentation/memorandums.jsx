import React from 'react';
import { ScrollText } from 'lucide-react-native';
import { C } from '@/constants/appTheme';
import DocPlaceholder from '@/components/ui/DocPlaceholder';

export default function MemorandumsScreen() {
  return (
    <DocPlaceholder
      icon={<ScrollText size={28} color={C.caramelText} />}
      title="Memorandums (MoU)"
      badge="Documentation"
      description="Draft and archive Memorandums of Understanding, scope agreements, and agency partnership terms."
    />
  );
}
