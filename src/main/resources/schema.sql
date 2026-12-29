create table if not exists members(handle varchar(24) primary key, pass varchar(120), bio varchar(140) default '');
create table if not exists lots(id varchar(36) primary key, title varchar(80), seller varchar(24), category varchar(32), pickup varchar(60), details varchar(700), photo mediumtext, price int, leader varchar(24), deadline bigint, created bigint);
create table if not exists offers(lot varchar(36), bidder varchar(24), amount int, placed bigint, primary key(lot,amount));
create table if not exists saved(handle varchar(24), lot varchar(36), primary key(handle,lot));
create table if not exists messages(lot varchar(36), sender varchar(24), buyer varchar(24), body varchar(500), sent bigint);
