#!/bin/sh
set -eu

# The legacy dump contains a fixed USE statement and trailing MySQL restore
# statements whose OLD_* variables were never initialized. Remove only those
# incompatible directives so Compose can select any configured database name.
sed \
    -e '1{/^USE /d;}' \
    -e '/SET SQL_MODE=@OLD_SQL_MODE/d' \
    -e '/SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS/d' \
    -e '/SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS/d' \
    -e '/SET SQL_NOTES=@OLD_SQL_NOTES/d' \
    /seed/dump.sql | mariadb --protocol=socket -uroot -p"${MARIADB_ROOT_PASSWORD}" "${MARIADB_DATABASE}"

mariadb --protocol=socket -uroot -p"${MARIADB_ROOT_PASSWORD}" "${MARIADB_DATABASE}" \
    < /seed/20260725_normalize_xt9_encoding.sql
