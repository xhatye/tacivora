import {runOffsiteBackup} from '../../server/offsite-backup.mjs';
export default async()=>{await runOffsiteBackup()};
export const config={schedule:'17 3 * * *'};
