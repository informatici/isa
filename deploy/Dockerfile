FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql \
    && a2enmod headers \
    && mkdir -p /var/www/storage/tmp \
    && chown -R www-data:www-data /var/www/storage/tmp

COPY deploy/docker/php.ini /usr/local/etc/php/conf.d/isa.ini
COPY deploy/docker/apache-security.conf /etc/apache2/conf-available/isa-security.conf
RUN a2enconf isa-security

COPY public /var/www/html/
COPY app /var/www/app/
RUN chown -R www-data:www-data /var/www/storage/tmp
