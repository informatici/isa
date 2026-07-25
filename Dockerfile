FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql \
    && a2enmod headers \
    && mkdir -p /var/www/html/tmp \
    && chown -R www-data:www-data /var/www/html/tmp

COPY docker/php.ini /usr/local/etc/php/conf.d/isa.ini
COPY docker/apache-security.conf /etc/apache2/conf-available/isa-security.conf
RUN a2enconf isa-security

COPY . /var/www/html/
RUN chown -R www-data:www-data /var/www/html/tmp
