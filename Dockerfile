FROM nginx:stable-alpine
COPY k8s/nginx.conf /etc/nginx/nginx.conf
COPY dist/ /site/
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["nginx", "-c", "/etc/nginx/nginx.conf", "-g", "daemon off;"]
