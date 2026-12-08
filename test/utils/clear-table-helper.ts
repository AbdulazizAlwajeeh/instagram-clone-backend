import { DataSource, EntityTarget, ObjectLiteral } from 'typeorm';

export async function clearTables(
    dataSource: DataSource,
    targets: EntityTarget<ObjectLiteral>[],
    schema: string = 'public',
): Promise<void> {
    if (process.env.NODE_ENV !== 'test') {
        throw new Error('truncateTable can only be executed when NODE_ENV=test');
    }

    if (targets.length === 0) return;

    const validIdentifier = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

    const formattedTables = targets.map((target) => {

        const metadata = dataSource.getMetadata(target);
        const tableName = metadata.tableName;
        const resolvedSchema = metadata.schema || schema;

        if (!validIdentifier.test(resolvedSchema) || !validIdentifier.test(tableName)) {
            throw new Error(`Invalid schema or table name: "${resolvedSchema}"."${tableName}"`);
        }

        return `"${resolvedSchema}"."${tableName}"`;
    });

    await dataSource.query(
        `TRUNCATE TABLE ${formattedTables.join(', ')} RESTART IDENTITY CASCADE;`,
    );
}
