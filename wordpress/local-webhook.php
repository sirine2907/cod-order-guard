<?php
/**
 * Plugin Name: Local n8n webhook (development only)
 * Description: Lets WooCommerce send webhooks to n8n on this computer.
 *
 * WordPress refuses to call local addresses and unusual ports, which is a good
 * protection on a real site. On a development site, copy this file to
 * wp-content/mu-plugins/. Do not install it on a live shop.
 *
 * @package Cod_Order_Guard
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_filter(
	'http_request_host_is_external',
	function ( $external, $host ) {
		return in_array( $host, array( 'localhost', '127.0.0.1' ), true ) ? true : $external;
	},
	10,
	2
);

add_filter(
	'http_allowed_safe_ports',
	function ( $ports, $host ) {
		if ( in_array( $host, array( 'localhost', '127.0.0.1' ), true ) ) {
			$ports[] = 5678;
		}
		return $ports;
	},
	10,
	2
);
