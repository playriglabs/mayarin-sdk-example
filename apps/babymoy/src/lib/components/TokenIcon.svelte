<script lang="ts">
  /** Logo from the Mayarin API; the first letter when there is none or it fails to load. */
  let { src, name, size = 20 }: { src?: string | null; name: string; size?: number } = $props();

  let failed = $state(false);
  $effect(() => {
    void src;
    failed = false;
  });
</script>

{#if src && !failed}
  <img {src} alt="" width={size} height={size} style:width="{size}px" style:height="{size}px" class="shrink-0 rounded-full object-contain" onerror={() => (failed = true)} />
{:else}
  <span style:width="{size}px" style:height="{size}px" class="grid shrink-0 place-items-center rounded-full bg-ink/10 text-[10px] font-medium">{name[0]}</span>
{/if}
