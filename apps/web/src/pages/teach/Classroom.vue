<script setup lang="ts">
defineOptions({ name: 'GroupClassroom' });
import { computed, onMounted, ref } from 'vue';
import type { OrgSession } from '@telltale/contracts';
import { OrgStoryStage } from '../../classroom';
import { clips, illustration, type Edition, type Library } from './library';
import { useEditionPhoto } from './photos';
import type { Workspace } from './workspace';

const { desk, lesson, library } = defineProps<{
  desk: Workspace;
  lesson: OrgSession;
  library: Library;
}>();

const emit = defineEmits<{ updated: [lesson: OrgSession] }>();
const feedback = desk.state;
const edition = ref<Edition>();
const media = computed(() => library.assets(lesson.sessionId, edition.value?.version ?? 0));
const audio = computed(() => (edition.value?.book ? clips(edition.value.book, media.value) : []));
const artwork = computed(() =>
  edition.value?.book ? illustration(edition.value.book, media.value) : '/valley.svg',
);

useEditionPhoto(desk, lesson.sessionId, edition, media);

onMounted(async () => {
  try {
    edition.value = await desk.request<Edition>('book', { sessionId: lesson.sessionId });
  } catch {
    feedback.error = '绘本暂不可用，可继续使用带课提示。';
  }
});

function handleCommand(
  command: 'pause' | 'resume' | 'rotate' | 'finish' | 'refresh',
  payload?: { pin?: string; games?: number },
) {
  void desk.run(async () => {
    const sessionId = lesson.sessionId;
    const next =
      command === 'refresh'
        ? await desk.request<OrgSession>('session', { sessionId })
        : await desk.request<OrgSession>(
            'advance',
            {
              sessionId,
              command,
              ...(command === 'finish'
                ? { pin: payload?.pin ?? '', games: payload?.games ?? 0 }
                : {}),
            },
            lesson.version,
          );
    emit('updated', next);
  });
}
</script>

<template>
  <OrgStoryStage
    :lesson="lesson"
    :book="edition?.book ?? undefined"
    :artwork="artwork"
    :audio="audio"
    :pages="media.pages"
    :busy="desk.state.busy"
    :error="desk.state.error"
    @command="handleCommand"
  />
</template>
