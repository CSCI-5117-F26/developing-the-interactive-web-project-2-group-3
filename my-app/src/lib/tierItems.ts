export type TierItem = {
    id: string;
    name: string;
    rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F' | 'unranked';
    position: number;
    image?: string;
    previewId?: string;
};

export function newItem(items: TierItem[], name: string, image?: string): TierItem {
    const position = items.reduce((next, item) =>
        item.rank === 'unranked' ? Math.max(next, item.position + 1) : next, 0);
    return { id: crypto.randomUUID(), name, rank: 'unranked', position, image};
}

export function rowItems(items: TierItem[], rank: TierItem['rank']) {
    return items.filter(item => item.rank === rank).sort((a, b) => a.position - b.position);
}

// The home page uses array order. Only change the destination row's metadata.
export function reorderRow(items: TierItem[], rank: TierItem['rank'], row: TierItem[]) {
    const positions = new Map(row.map((item, index) => [item.id, index]));
    return items.map(item => {
        const position = positions.get(item.id);
        return position === undefined ? item : { ...item, rank, position };
    });
}
